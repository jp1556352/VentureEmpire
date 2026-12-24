
import {
    developerLogin,
    developerLogout,
    getDeveloperPermissions
} from './developer-auth.js';

const panel = document.createElement('dialog');

panel.innerHTML = `
    <h2>Developer Tools</h2>
    <form id="dev-login">
        <input type="email" name="email"
            placeholder="Email" required>
        <input type="password" name="password"
            placeholder="Password" required>
        <button type="submit">Sign in</button>
    </form>
    <a href="developer-reset.html" target="_blank" rel="noopener noreferrer">
        Forgot password?
    </a>
    <p id="dev-status"></p>
    <button id="dev-logout">Sign out</button>
    <button id="dev-close">Close</button>
`;

document.body.appendChild(panel);

const button = document.createElement('button');
button.textContent = 'Developer Tools';

button.style.cssText = `
    position: static;
    margin-left: 7px;
    vertical-align: middle;
    background: #a3ff32;
    color: black;
    padding: 12px 20px;
    border-radius: 8px;
    cursor: pointer;
`;
`;

const privacyButton = document.querySelector(
    'button[onclick="resetConsent()"]'
);

if (privacyButton) {
    privacyButton.insertAdjacentElement('afterend', button);
} else {
    document.body.appendChild(button);
}

const status = panel.querySelector('#dev-status');

async function refresh() {
    const permissions = await getDeveloperPermissions();

    status.textContent = permissions
        ? `Master access: ${permissions.master_access ? 'Enabled' : 'Disabled'}
           | Test funds: ${permissions.test_funds ? 'Enabled' : 'Disabled'}`
        : 'Developer sign-in required';
}

button.onclick = async () => {
    panel.showModal();
    await refresh();
};

panel.querySelector('#dev-login').onsubmit = async event => {
    event.preventDefault();

    const form = new FormData(event.target);

    try {
        await developerLogin(
            form.get('email'),
            form.get('password')
        );

        event.target.reset();
        await refresh();
    } catch (error) {
        status.textContent = error.message;
    }
};

panel.querySelector('#dev-logout').onclick = async () => {
    await developerLogout();
    await refresh();
};

panel.querySelector('#dev-close').onclick = () => {
    panel.close();
};
