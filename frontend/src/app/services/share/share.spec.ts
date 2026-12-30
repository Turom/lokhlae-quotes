import { Clipboard } from '@angular/cdk/clipboard';
import { APP_BASE_HREF } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ShareService } from './share';

describe('ShareService', () => {
  const url = `${location.origin}/en/quotes/6`;
  const copy = vi.fn<(text: string) => boolean>();
  const openMessage = vi.fn();
  let service: ShareService;

  beforeEach(() => {
    copy.mockReset().mockReturnValue(true);
    openMessage.mockReset();
    TestBed.configureTestingModule({
      providers: [
        { provide: APP_BASE_HREF, useValue: '/en/' },
        { provide: Clipboard, useValue: { copy } },
        { provide: MatSnackBar, useValue: { open: openMessage } },
      ],
    });
    service = TestBed.inject(ShareService);
  });

  afterEach(() => Reflect.deleteProperty(navigator, 'share'));

  function stubShareMenu(share: () => Promise<void>): void {
    Object.defineProperty(navigator, 'share', { configurable: true, value: share });
  }

  function message(): unknown {
    return openMessage.mock.lastCall?.[0];
  }

  it('opens the share menu of the device with only the link', async () => {
    const share = vi.fn(() => Promise.resolve());
    stubShareMenu(share);
    await service.share('/quotes/6');

    expect(share).toHaveBeenCalledWith({ url });
    expect(copy).not.toHaveBeenCalled();
  });

  it('does nothing more when the visitor closes the share menu', async () => {
    stubShareMenu(() => Promise.reject(new DOMException('Closed', 'AbortError')));
    await service.share('/quotes/6');

    expect(copy).not.toHaveBeenCalled();
    expect(openMessage).not.toHaveBeenCalled();
  });

  it('copies the link when the share menu fails', async () => {
    stubShareMenu(() => Promise.reject(new DOMException('Refused', 'NotAllowedError')));
    await service.share('/quotes/6');

    expect(copy).toHaveBeenCalledWith(url);
    expect(message()).toBe('Lien copié');
  });

  it('copies the link, in the current language, when the browser has no share menu', async () => {
    await service.share('/quotes/6');

    expect(copy).toHaveBeenCalledWith(url);
    expect(message()).toBe('Lien copié');
  });

  it('says when the link could not be copied, until the visitor closes the message', async () => {
    copy.mockReturnValue(false);
    await service.share('/quotes/6');

    expect(openMessage).toHaveBeenCalledExactlyOnceWith('Impossible de copier le lien', 'Fermer', {
      verticalPosition: 'top',
    });
  });
});
