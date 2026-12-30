import { Component } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ADMIN_LIST_URL, ADMIN_URL } from '../../../app.paths';
import { Icon } from '../../../shared/icon/icon';
import { ADMIN_ICONS } from '../admin-icons';

/**
 * The links between the two main pages of the back office, at the bottom of the screen, where a thumb reaches them.
 * Each page contains it, and puts it there with the mixin `sticky-admin-nav`.
 */
@Component({
  selector: 'app-admin-nav',
  imports: [Icon, MatButton, RouterLink, RouterLinkActive],
  templateUrl: './admin-nav.html',
  styleUrl: './admin-nav.scss',
})
export class AdminNav {
  protected readonly icons = ADMIN_ICONS;
  protected readonly addUrl = ADMIN_URL;
  protected readonly listUrl = ADMIN_LIST_URL;
}
