import {
  APP_ID,
  MANIFEST_URL,
  fetchReleaseManifest,
  formatReleaseDate,
  validateManifest,
} from './releaseManifest';

const validManifest = () => ({
  releaseEnvironment: 'production',
  updatedAt: '2026-12-09T13:06:09Z',
  apps: {
    [APP_ID]: {
      available: true,
      name: 'JobCare Employee',
      packageName: 'com.jobcare.voice',
      version: '1.0.0',
      versionCode: 1,
      minimumVersionCode: 1,
      apkUrl: 'https://jobcare.co.in/downloads/jobcare-employee.apk',
      sha256: '269852ab299bf097f104e327167ad4b977a01ec9cc21dd3728e43287e315bbed',
      fileSize: 26045031,
      fileSizeMb: 24.84,
      minimumAndroidVersion: 'Android 5.0 (API 21) or later',
      targetAndroidVersion: 'Android 14 (API 34)',
      releaseNotes: 'Voice job search in 7 Indian languages.',
    },
  },
});

describe('release manifest', () => {
  test('constants point at the production manifest', () => {
    expect(MANIFEST_URL).toBe('/downloads/manifest.json');
    expect(APP_ID).toBe('employee');
  });

  test('accepts a valid production manifest and normalizes fields', () => {
    const result = validateManifest(validManifest());
    expect(result.version).toBe('1.0.0');
    expect(result.versionCode).toBe(1);
    expect(result.fileSize).toBe(26045031);
    expect(result.apkUrl).toMatch(/^https:\/\//);
    expect(result.sha256).toHaveLength(64);
  });

  test('rejects non-production environments and unavailable apps', () => {
    const staging = validManifest();
    staging.releaseEnvironment = 'staging';
    expect(() => validateManifest(staging)).toThrow(/production/i);

    const unavailable = validManifest();
    unavailable.apps[APP_ID].available = false;
    expect(() => validateManifest(unavailable)).toThrow(/not currently available/i);
  });

  test('rejects insecure URLs, bad hashes and invalid versions', () => {
    const insecure = validManifest();
    insecure.apps[APP_ID].apkUrl = 'http://jobcare.co.in/app.apk';
    expect(() => validateManifest(insecure)).toThrow(/HTTPS/i);

    const badHash = validManifest();
    badHash.apps[APP_ID].sha256 = 'not-a-hash';
    expect(() => validateManifest(badHash)).toThrow(/checksum/i);

    const badVersion = validManifest();
    badVersion.apps[APP_ID].versionCode = 0;
    expect(() => validateManifest(badVersion)).toThrow(/build number/i);
  });

  test('fetchReleaseManifest returns validated data', async () => {
    const fetcher = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => validManifest(),
    });
    const result = await fetchReleaseManifest(fetcher);
    expect(fetcher).toHaveBeenCalledWith(MANIFEST_URL, { cache: 'no-store' });
    expect(result.packageName).toBe('com.jobcare.voice');
  });

  test('fetchReleaseManifest reports network and JSON errors', async () => {
    await expect(
      fetchReleaseManifest(jest.fn().mockResolvedValue({ ok: false, status: 503 })),
    ).rejects.toThrow(/HTTP 503/);
    await expect(
      fetchReleaseManifest(jest.fn().mockResolvedValue({ ok: true, json: async () => { throw new Error('x'); } })),
    ).rejects.toThrow(/not valid JSON/);
  });

  test('formats release date', () => {
    expect(formatReleaseDate('2026-12-09T13:06:09Z')).toMatch(/2026/);
    expect(formatReleaseDate('not-a-date')).toBe('');
  });
});
