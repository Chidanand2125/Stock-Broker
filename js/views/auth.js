/**
 * VentureBridge — Auth View (Login, Register with 5 Roles, One-Click Demo Personas)
 */

import { APP_NAME, ROLES } from '../config.js';
import { DEMO_PASSWORD_NOTE } from '../seed-data.js';
import { store } from '../store.js';
import { showToast } from '../ui-components.js';
import { escapeHtml, icon } from '../utils.js';

export function renderAuth(container, { params, navigate, onAuthenticated }) {
  let mode = params.get('mode') === 'login' ? 'login' : 'register';
  let selectedRole = ROLES[params.get('role')] ? params.get('role') : 'investor';

  function draw() {
    container.innerHTML = `
      <div class="auth-page">
        <aside class="auth-aside">
          <div>
            <a href="#/" class="brand brand-light">
              <span class="brand-mark"><svg width="18" height="18" viewBox="0 0 32 32" fill="none"><path d="M5 23L13 9l5 10 9-12" stroke="#D8B36A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
              <span>${APP_NAME}</span>
            </a>
            <h2>Where serious Indian capital meets ambitious builders.</h2>
            <p>Sign in with your account or switch directly into any pre-seeded role persona to test every module right away.</p>

            <div class="persona-list">
              ${Object.values(ROLES)
                .map((r) => {
                  const demoUser = store.state.users.find((u) => u.role === r.id);
                  return `
                  <button class="persona-btn" data-demo-persona="${r.id}">
                    <div>
                      <strong>${escapeHtml(r.label)}</strong>
                      <small>${demoUser ? `${escapeHtml(demoUser.name)} &bull; ${escapeHtml(demoUser.email)}` : 'Demo access'}</small>
                    </div>
                    <span class="badge badge-neutral" style="background:rgba(255,255,255,0.14);color:#fff;">Enter ${icon('arrowRight', 12)}</span>
                  </button>
                `;
                })
                .join('')}
            </div>
          </div>

          <div style="font-size:0.78rem;color:#829B93;">
            Demo password for all seeded accounts: <span class="mono" style="color:#fff;">${DEMO_PASSWORD_NOTE}</span><br/>
            Storage engine: <strong style="color:#D8B36A;">${store.mode === 'firebase' ? 'Cloud Firestore Live' : 'Local Demo Adapter (Firebase Ready)'}</strong>
          </div>
        </aside>

        <main class="auth-main">
          <div class="auth-box">
            <div class="row-between" style="margin-bottom:20px;">
              <div>
                <h2 style="font-size:1.55rem;">${mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
                <p style="font-size:0.84rem;color:var(--ink-muted);">${mode === 'login' ? 'Sign in to access your private desk.' : 'Choose your role in the VentureBridge network.'}</p>
              </div>
              <a href="#/" class="btn btn-ghost btn-sm">Home</a>
            </div>

            <div class="tabs" style="width:100%;margin-bottom:20px;">
              <button class="tab-btn ${mode === 'login' ? 'active' : ''}" style="flex:1;" data-auth-mode="login">Sign In</button>
              <button class="tab-btn ${mode === 'register' ? 'active' : ''}" style="flex:1;" data-auth-mode="register">Register</button>
            </div>

            <div id="auth-error"></div>

            ${
              mode === 'login'
                ? `
              <form id="login-form">
                <div class="field">
                  <label for="login-email">Email Address</label>
                  <input id="login-email" type="email" required placeholder="vikram@deccancapital.in" value="vikram@deccancapital.in" />
                </div>
                <div class="field">
                  <label for="login-password">Password</label>
                  <input id="login-password" type="password" required placeholder="Enter password" value="${DEMO_PASSWORD_NOTE}" />
                </div>
                <button type="submit" class="btn btn-primary btn-block btn-lg" style="margin-top:8px;">Sign In ${icon('arrowRight', 16)}</button>
                <p style="text-align:center;font-size:0.78rem;color:var(--ink-muted);margin-top:14px;">
                  Pre-filled with demo Investor credentials. Click any persona on the left to switch roles.
                </p>
              </form>
            `
                : `
              <form id="register-form">
                <div class="field">
                  <label for="reg-role">Account Role</label>
                  <select id="reg-role">
                    ${Object.values(ROLES)
                      .map(
                        (r) => `<option value="${r.id}" ${r.id === selectedRole ? 'selected' : ''}>${escapeHtml(r.label)}</option>`
                      )
                      .join('')}
                  </select>
                  <small>${escapeHtml(ROLES[selectedRole].description)}</small>
                </div>
                <div class="form-grid">
                  <div class="field">
                    <label for="reg-name">Full Name *</label>
                    <input id="reg-name" type="text" required placeholder="e.g. Priya Nair" />
                  </div>
                  <div class="field">
                    <label for="reg-city">City *</label>
                    <input id="reg-city" type="text" required placeholder="e.g. Mumbai" />
                  </div>
                </div>
                <div class="field" style="margin-top:12px;">
                  <label for="reg-org">Company / Firm / Fund Name</label>
                  <input id="reg-org" type="text" placeholder="e.g. Malabar Angels or Indie Labs" />
                </div>
                <div class="form-grid">
                  <div class="field">
                    <label for="reg-email">Work Email *</label>
                    <input id="reg-email" type="email" required placeholder="you@company.in" />
                  </div>
                  <div class="field">
                    <label for="reg-phone">Phone / WhatsApp *</label>
                    <input id="reg-phone" type="tel" required placeholder="+91 98XXX XXXXX" />
                  </div>
                </div>
                <div class="field" style="margin-top:12px;">
                  <label for="reg-password">Password *</label>
                  <input id="reg-password" type="password" required minlength="6" placeholder="Min. 6 characters" />
                </div>
                <button type="submit" class="btn btn-primary btn-block btn-lg" style="margin-top:10px;">Create Account &amp; Enter ${icon('arrowRight', 16)}</button>
              </form>
            `
            }
          </div>
        </main>
      </div>
    `;

    container.querySelectorAll('[data-auth-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        mode = btn.dataset.authMode;
        draw();
      });
    });

    container.querySelectorAll('[data-demo-persona]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = store.loginAsDemo(btn.dataset.demoPersona);
        if (res.ok) {
          showToast(`Signed in as ${res.user.name} (${ROLES[res.user.role].shortLabel})`, 'success');
          onAuthenticated();
        }
      });
    });

    const roleSelect = container.querySelector('#reg-role');
    if (roleSelect) {
      roleSelect.addEventListener('change', () => {
        selectedRole = roleSelect.value;
        roleSelect.nextElementSibling.textContent = ROLES[selectedRole].description;
      });
    }

    const errBox = container.querySelector('#auth-error');
    const loginForm = container.querySelector('#login-form');
    if (loginForm) {
      loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = container.querySelector('#login-email').value;
        const password = container.querySelector('#login-password').value;
        const res = store.login(email, password);
        if (!res.ok) {
          errBox.innerHTML = `<div class="form-error">${escapeHtml(res.error)}</div>`;
          return;
        }
        showToast(`Welcome back, ${res.user.name}!`, 'success');
        onAuthenticated();
      });
    }

    const regForm = container.querySelector('#register-form');
    if (regForm) {
      regForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const res = store.register({
          role: container.querySelector('#reg-role').value,
          name: container.querySelector('#reg-name').value,
          city: container.querySelector('#reg-city').value,
          organization: container.querySelector('#reg-org').value,
          email: container.querySelector('#reg-email').value,
          phone: container.querySelector('#reg-phone').value,
          password: container.querySelector('#reg-password').value,
        });
        if (!res.ok) {
          errBox.innerHTML = `<div class="form-error">${escapeHtml(res.error)}</div>`;
          return;
        }
        showToast('Account created! Welcome to VentureBridge.', 'success');
        onAuthenticated();
      });
    }

    // Keep navigate used cleanly
    container.querySelector('a[href="#/"]')?.addEventListener('click', (e) => {
      e.preventDefault();
      navigate('#/');
    });
  }

  draw();
}
