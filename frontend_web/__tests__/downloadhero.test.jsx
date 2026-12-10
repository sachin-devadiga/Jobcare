import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import DownloadHero from '@/components/landing/DownloadHero';

const manifest = {
  releaseEnvironment: 'production',
  updatedAt: '2026-12-09T13:06:09Z',
  apps: {
    employee: {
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
      releaseNotes: 'Voice job search in 7 Indian languages.',
    },
  },
};

afterEach(() => {
  jest.restoreAllMocks();
});

describe('DownloadHero', () => {
  test('loads release details and uses the APK URL from the manifest', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => manifest,
    });

    render(<DownloadHero />);

    expect(screen.getByText(/Loading the latest release/)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText(/Version 1\.0\.0 \(build 1\)/)).toBeInTheDocument());

    const link = screen.getByRole('link', { name: /Download APK/ });
    expect(link).toHaveAttribute('href', manifest.apps.employee.apkUrl);
    expect(screen.getByText(/Voice job search in 7 Indian languages/)).toBeInTheDocument();
    expect(screen.getByText(/Android devices only/)).toBeInTheDocument();
  });

  test('shows an error with retry when the manifest cannot load', async () => {
    global.fetch = jest.fn()
      .mockRejectedValueOnce(new Error('network down'))
      .mockResolvedValueOnce({ ok: true, json: async () => manifest });

    render(<DownloadHero />);

    await waitFor(() => expect(screen.getByText(/Release details unavailable/)).toBeInTheDocument());
    expect(screen.getByText(/network down/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Retry/ }));
    await waitFor(() => expect(screen.getByText(/Version 1\.0\.0 \(build 1\)/)).toBeInTheDocument());
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });

  test('reports an unavailable release without a download button', async () => {
    const unavailable = JSON.parse(JSON.stringify(manifest));
    unavailable.apps.employee.available = false;
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => unavailable });

    render(<DownloadHero />);

    await waitFor(() => expect(screen.getByText(/not currently available/i)).toBeInTheDocument());
    expect(screen.queryByRole('link', { name: /Download APK/ })).not.toBeInTheDocument();
  });
});
