(() => {
    'use strict';

    const settings = document.querySelector('[data-cookie-settings]');
    if (!settings) return;

    const measurementId = 'G-BD9MJ46EJ0';
    const disableKey = 'ga-disable-' + measurementId;
    const choiceKey = 'venturely.analyticsConsent.v2';
    const maxAge = 180 * 24 * 60 * 60;
    const projectUrl = new URL('./', location.href);
    const page = document.body.dataset.analyticsPage;
    const query = new URLSearchParams(location.search);
    const hash = new URLSearchParams(location.hash.slice(1));
    const authFields = ['code', 'state', 'access_token', 'refresh_token', 'error', 'error_description', 'error_code'];
    const isAuthReturn = authFields.some(field => query.has(field) || hash.has(field));
    const canMeasure = Boolean(page) && !isAuthReturn;
    let tagInstalled = false;
    let measuring = false;
    let openedFromSettings = false;

    function savedChoice() {
        try {
            const saved = JSON.parse(localStorage.getItem(choiceKey));
            if (saved?.expiresAt > Date.now() && ['accept', 'reject'].includes(saved.choice)) {
                return saved.choice;
            }
        } catch {
            // The current page still honours the buttons when browser storage is blocked.
        }
        return null;
    }

    function removeAnalyticsCookies() {
        for (const cookie of document.cookie.split(';')) {
            const name = cookie.split('=')[0].trim();
            if (/^venturely_+ga(?:_|$)/.test(name)) {
                document.cookie = name + '=; Max-Age=0; Path=' + projectUrl.pathname;
            }
        }
    }

    function measurePage() {
        if (!canMeasure || measuring) return;

        window[disableKey] = false;
        measuring = true;
        const details = {
            page_location: new URL(page === 'hub' ? 'landing.html' : './', projectUrl).href,
            page_referrer: '',
            page_title: document.title
        };

        if (!tagInstalled) {
            window.dataLayer = window.dataLayer || [];
            window.gtag = function () {
                window.dataLayer.push(arguments);
            };
            window.gtag('consent', 'default', {
                analytics_storage: 'granted',
                ad_storage: 'denied',
                ad_user_data: 'denied',
                ad_personalization: 'denied'
            });
            window.gtag('js', new Date());
            window.gtag('config', measurementId, {
                ...details,
                send_page_view: false,
                allow_google_signals: false,
                allow_ad_personalization_signals: false,
                cookie_domain: 'none',
                cookie_path: projectUrl.pathname,
                cookie_prefix: 'venturely',
                cookie_expires: maxAge,
                cookie_update: false
            });

            const tag = document.createElement('script');
            tag.async = true;
            tag.referrerPolicy = 'no-referrer';
            tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
            document.head.append(tag);
            tagInstalled = true;
        }

        window.gtag('event', 'page_view', { ...details, send_to: measurementId });
    }

    const panel = document.createElement('section');
    panel.id = 'analytics-preferences';
    panel.className = 'analytics-prompt';
    panel.setAttribute('aria-labelledby', 'analytics-preferences-title');
    panel.innerHTML = [
        '<h2 id="analytics-preferences-title" tabindex="-1">Optional analytics cookies</h2>',
        '<p>VentureEmpire uses Google Analytics to count visits and understand how people use the hub and game. Google receives device, approximate location and usage information. You can reject analytics and still play. <a href="privacy.html">Privacy and cookies</a>.</p>',
        '<div class="analytics-prompt-actions">',
        '<button type="button" data-choice="reject">Reject analytics</button>',
        '<button type="button" data-choice="accept">Accept analytics</button>',
        '</div>'
    ].join('');
    document.body.append(panel);

    const settingsButton = document.createElement('button');
    settingsButton.type = 'button';
    settingsButton.className = 'cookie-control';
    settingsButton.textContent = 'Cookie settings';
    settingsButton.setAttribute('aria-controls', panel.id);
    settings.append(settingsButton);

    function showPanel(visible) {
        panel.hidden = !visible;
        settingsButton.setAttribute('aria-expanded', String(visible));
        if (visible && openedFromSettings) panel.querySelector('h2').focus();
        if (!visible && openedFromSettings) {
            settingsButton.focus({ preventScroll: true });
            openedFromSettings = false;
        }
    }

    function applyChoice(choice) {
        window[disableKey] = choice !== 'accept' || !canMeasure;
        if (choice === 'accept') {
            measurePage();
        } else {
            measuring = false;
            removeAnalyticsCookies();
        }
        showPanel(canMeasure && choice === null);
    }

    settingsButton.addEventListener('click', () => {
        openedFromSettings = panel.hidden;
        showPanel(panel.hidden);
    });

    panel.addEventListener('keydown', event => {
        if (event.key === 'Escape') showPanel(false);
    });

    for (const button of panel.querySelectorAll('[data-choice]')) {
        button.addEventListener('click', () => {
            const choice = button.dataset.choice;
            try {
                localStorage.setItem(choiceKey, JSON.stringify({
                    choice,
                    expiresAt: Date.now() + maxAge * 1000
                }));
            } catch {
                // Honour the choice for this page even if it cannot be saved.
            }
            applyChoice(choice);
        });
    }

    window.addEventListener('storage', event => {
        if (event.key === choiceKey || event.key === null) applyChoice(savedChoice());
    });
    window.addEventListener('pageshow', event => {
        if (event.persisted) applyChoice(savedChoice());
    });

    applyChoice(savedChoice());
})();
