import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { Login } from './login';
import { AuthService } from '../../auth/auth.service';

class AuthServiceMock {
  login = jasmine.createSpy('login').and.returnValue(Promise.resolve());
}

describe('Login (standalone)', () => {
  let component: Login;
  let auth: AuthServiceMock;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Login, RouterTestingModule],
      providers: [{ provide: AuthService, useClass: AuthServiceMock }],
    }).compileComponents();

    const fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    auth = TestBed.inject(AuthService) as any;
    router = TestBed.inject(Router);

    spyOn(console, 'error'); // keep error-path quiet
  });

  it('should create with default form state', () => {
    expect(component).toBeTruthy();
    expect(component.pending()).toBeFalse();
    expect(component.form.valid).toBeFalse(); // username & password required
    expect(component.form.get('rememberMe')?.value).toBeTrue(); // default true
  });

  it('onSubmit does nothing when form is invalid', async () => {
    const navSpy = spyOn(router, 'navigateByUrl').and.resolveTo(true);

    await component.onSubmit();

    expect(auth.login).not.toHaveBeenCalled();
    expect(navSpy).not.toHaveBeenCalled();
    expect(component.pending()).toBeFalse();
  });

  it('onSubmit (success): calls auth.login with form values, navigates, toggles pending', async () => {
    // Make form valid
    component.form.setValue({ username: 'alice', password: 'p@ss', rememberMe: true });

    // Use a pending promise so we can assert pending() becomes true immediately
    let resolve!: () => void;
    auth.login.and.returnValue(new Promise<void>((r) => (resolve = r)));

    const navSpy = spyOn(router, 'navigateByUrl').and.resolveTo(true);

    const submitPromise = component.onSubmit(); // do not await yet
    expect(component.pending()).toBeTrue();     // flipped to true immediately

    // Finish the login
    resolve();
    await submitPromise;

    expect(auth.login).toHaveBeenCalledTimes(1);
    expect(auth.login).toHaveBeenCalledWith({
      username: 'alice',
      password: 'p@ss',
      rememberMe: true,
    });

    expect(navSpy).toHaveBeenCalledWith('/admin/bands');
    expect(component.pending()).toBeFalse();
  });

  it('onSubmit (error): logs error, does not navigate, pending reset', async () => {
    component.form.setValue({ username: 'bob', password: 'wrong', rememberMe: false });

    auth.login.and.returnValue(Promise.reject(new Error('bad creds')));
    const navSpy = spyOn(router, 'navigateByUrl').and.resolveTo(true);

    await component.onSubmit();

    expect(auth.login).toHaveBeenCalledWith({
      username: 'bob',
      password: 'wrong',
      rememberMe: false,
    });
    expect(navSpy).not.toHaveBeenCalled();
    expect(console.error).toHaveBeenCalled(); // error path
    expect(component.pending()).toBeFalse();
  });
});
