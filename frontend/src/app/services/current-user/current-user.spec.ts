import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { UserResponse, provideApi } from '../../api';
import { CurrentUserService } from './current-user';

describe('CurrentUserService', () => {
  const ME = '/api/v1/auth/me';
  let currentUser: CurrentUserService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideApi(''), provideHttpClientTesting()] });
    currentUser = TestBed.inject(CurrentUserService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('asks the backend once for everybody', () => {
    const answers: UserResponse[] = [];
    currentUser.user.subscribe((user) => answers.push(user));
    http.expectOne(ME).flush({ name: 'Mémé' });
    currentUser.user.subscribe((user) => answers.push(user));

    expect(answers).toEqual([{ name: 'Mémé' }, { name: 'Mémé' }]);
  });

  it('asks again after a refresh', () => {
    currentUser.user.subscribe();
    http.expectOne(ME).flush({ name: 'Mémé' });

    let name: string | undefined;
    currentUser.refresh().subscribe((user) => (name = user.name));
    http.expectOne(ME).flush({ name: 'Val' });

    expect(name).toBe('Val');
  });
});
