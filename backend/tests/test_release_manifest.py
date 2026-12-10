"""Tests for the production release manifest and version-check API."""
import json

import pytest
from django.core.cache import cache
from django.test import override_settings
from rest_framework.test import APIClient

from system.views import ReleaseManifestError, load_release_manifest, resolve_update, split_release_notes

URL = '/api/v1/system/version/'


@pytest.fixture(autouse=True)
def clear_cache():
    cache.clear()
    yield
    cache.clear()


def write_manifest(tmp_path, **overrides):
    manifest = {
        'releaseEnvironment': 'production',
        'updatedAt': '2026-12-09T13:06:09Z',
        'apps': {
            'employee': {
                'available': True,
                'name': 'JobCare Employee',
                'packageName': 'com.jobcare.voice',
                'version': '1.2.0',
                'versionCode': 5,
                'minimumVersionCode': 3,
                'apkUrl': 'https://jobcare.co.in/downloads/jobcare-employee.apk',
                'sha256': 'a' * 64,
                'fileSize': 26045031,
                'releaseNotes': 'Faster search. SMS OTP login.',
            }
        },
    }
    manifest['apps']['employee'].update(overrides)
    path = tmp_path / 'manifest.json'
    path.write_text(json.dumps(manifest), encoding='utf-8')
    return path


def test_version_endpoint_returns_real_manifest_values():
    response = APIClient().get(URL, {'platform': 'android'})
    assert response.status_code == 200
    data = response.json()['data']
    release = load_release_manifest()['app']
    assert data['version'] == release['version']
    assert data['version_code'] == release['versionCode']
    assert data['minimum_supported_version_code'] == 1
    assert data['download_url'].startswith('https://')
    assert len(data['sha256']) == 64
    assert data['force_update'] is False
    assert data['package_name'] == 'com.jobcare.voice'


def test_older_build_gets_optional_update(tmp_path):
    path = write_manifest(tmp_path)
    with override_settings(RELEASE_MANIFEST_PATH=str(path)):
        response = APIClient().get(URL, {'platform': 'android', 'current_version_code': 4})
    data = response.json()['data']
    assert data['update_available'] is True
    assert data['force_update'] is False
    assert data['version_code'] == 5


def test_unsupported_old_build_is_forced_to_update(tmp_path):
    path = write_manifest(tmp_path)
    with override_settings(RELEASE_MANIFEST_PATH=str(path)):
        response = APIClient().get(URL, {'platform': 'android', 'current_version_code': 2})
    data = response.json()['data']
    assert data['force_update'] is True
    assert data['update_available'] is True
    assert 'https://jobcare.co.in/download/' == data['download_page_url']


def test_current_and_newer_builds_do_not_downgrade(tmp_path):
    path = write_manifest(tmp_path)
    with override_settings(RELEASE_MANIFEST_PATH=str(path)):
        current = APIClient().get(URL, {'platform': 'android', 'current_version_code': 5}).json()['data']
        newer = APIClient().get(URL, {'platform': 'android', 'current_version_code': 9}).json()['data']
    assert current['update_available'] is False
    assert newer['update_available'] is False
    assert newer['force_update'] is False


def test_non_android_platform_has_no_update():
    data = APIClient().get(URL, {'platform': 'ios'}).json()['data']
    assert data['update_available'] is False
    assert data['platform'] == 'ios'


def test_invalid_manifest_fails_closed(tmp_path):
    path = write_manifest(tmp_path)
    manifest = json.loads(path.read_text(encoding='utf-8'))
    manifest['releaseEnvironment'] = 'staging'
    path.write_text(json.dumps(manifest), encoding='utf-8')
    with override_settings(RELEASE_MANIFEST_PATH=str(path)):
        response = APIClient().get(URL, {'platform': 'android'})
    assert response.status_code == 503
    assert response.json()['success'] is False
    assert response.json()['data']['update_available'] is False


def test_loader_rejects_insecure_apk_url(tmp_path):
    path = write_manifest(tmp_path, apkUrl='http://jobcare.co.in/app.apk')
    with override_settings(RELEASE_MANIFEST_PATH=str(path)):
        with pytest.raises(ReleaseManifestError, match='HTTPS'):
            load_release_manifest(path)


def test_release_notes_are_split_for_the_app_ui():
    notes = split_release_notes('Faster search. SMS OTP login. Bug fixes')
    assert notes == ['Faster search.', 'SMS OTP login.', 'Bug fixes']


def test_resolve_update_never_reports_downgrade():
    manifest = load_release_manifest()
    payload = resolve_update(manifest, 99)
    assert payload['update_available'] is False
    assert payload['version_code'] == manifest['app']['versionCode']
