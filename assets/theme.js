(() => {
    const THEMES = [
        { id: 'light',      label: 'Light',              swatch: '#f4f4f0' },
        { id: 'paperback',  label: 'Paperback',          swatch: '#dfd3be' },
        { id: 'lichen',     label: 'Lichen Paper',       swatch: '#cbd6cb' },
        { id: 'lightblue',  label: 'Light Blue',         swatch: '#9fb0ba' },
        { id: 'zine',       label: 'Zine',               swatch: '#bdbdbb' },
        { id: 'amber',      label: 'Amber',     swatch: '#d6b075' },
        { id: 'forest',     label: 'Overgrown Concrete', swatch: '#485e51' },
        { id: 'north-sea',  label: 'North Sea',          swatch: '#4a5b6b' },
        { id: 'peat',       label: 'Peat & Oat',         swatch: '#6b5d52' },
        { id: 'graphite',   label: 'Graphite',           swatch: '#545452' },
        { id: 'terminal',   label: 'Terminal',         swatch: '#00ff00' }
    ];

    const VALID_IDS = new Set(THEMES.map(t => t.id));

    const THEME_VARS = [
        '--bg-color', '--text-color', '--border-color', '--shadow-color',
        '--link-bg', '--link-hover-bg', '--link-hover-text', '--quote-bg'
    ];

    function normalizeHex(raw) {
        if (typeof raw !== 'string') return null;
        let hex = raw.trim().replace(/^#/, '');
        if (/^[0-9a-f]{3}$/i.test(hex)) {
            hex = hex.split('').map(c => c + c).join('');
        }
        return /^[0-9a-f]{6}$/i.test(hex) ? `#${hex.toLowerCase()}` : null;
    }

    function hexToRgb(hex) {
        const n = parseInt(hex.slice(1), 16);
        return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
    }

    function mixHex(hex1, hex2, weight2) {
        const c1 = hexToRgb(hex1);
        const c2 = hexToRgb(hex2);
        const w1 = 1 - weight2;
        const toHex = v => Math.round(v).toString(16).padStart(2, '0');
        return `#${toHex(c1.r * w1 + c2.r * weight2)}${toHex(c1.g * w1 + c2.g * weight2)}${toHex(c1.b * w1 + c2.b * weight2)}`;
    }

    function isLightBg(hex) {
        const { r, g, b } = hexToRgb(hex);
        return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.45;
    }

    function clearCustomVars() {
        THEME_VARS.forEach(v => document.body.style.removeProperty(v));
    }

    function applyCustomTheme(bgRaw, textRaw) {
        const bg = normalizeHex(bgRaw);
        const text = normalizeHex(textRaw);
        if (!bg || !text) return false;

        const light = isLightBg(bg);
        const palette = {
            '--bg-color': bg,
            '--text-color': text,
            '--border-color': mixHex(bg, text, light ? 0.78 : 0.35),
            '--shadow-color': light ? text : mixHex(bg, '#000000', 0.75),
            '--link-bg': mixHex(bg, text, 0.12),
            '--link-hover-bg': text,
            '--link-hover-text': bg,
            '--quote-bg': mixHex(bg, text, 0.06)
        };

        document.body.setAttribute('data-theme', 'custom');
        Object.entries(palette).forEach(([prop, val]) => {
            document.body.style.setProperty(prop, val);
        });

        localStorage.setItem('site-theme', 'custom');
        localStorage.setItem('site-custom-theme', JSON.stringify({ bg, text }));
        return true;
    }

    function applyPresetTheme(themeName) {
        const target = VALID_IDS.has(themeName) ? themeName : 'light';
        clearCustomVars();
        document.body.setAttribute('data-theme', target);
        localStorage.setItem('site-theme', target);
    }

    // Restore saved theme on page load
    const savedTheme = localStorage.getItem('site-theme') || 'light';
    if (savedTheme === 'custom') {
        try {
            const savedCustom = JSON.parse(localStorage.getItem('site-custom-theme') || '{}');
            if (!applyCustomTheme(savedCustom.bg, savedCustom.text)) {
                applyPresetTheme('light');
            }
        } catch {
            applyPresetTheme('light');
        }
    } else {
        applyPresetTheme(savedTheme);
    }

    // Build and inject the theme selector UI into .theme-selector
    document.addEventListener('DOMContentLoaded', () => {
        const container = document.querySelector('.theme-selector');
        if (!container) return;

        const label = document.createElement('p');
        label.className = 'theme-label';
        label.textContent = 'theme:';

        const swatchesWrap = document.createElement('div');
        swatchesWrap.className = 'theme-swatches';

        const toggleBtn = document.createElement('button');
        toggleBtn.className = 'swatch';
        toggleBtn.id = 'custom-theme-toggle';
        toggleBtn.title = 'Add your own theme';

        const panel = document.createElement('div');
        panel.id = 'custom-theme-panel';
        panel.className = 'custom-theme-panel';
        panel.hidden = true;

        const updateToggleSymbol = () => {
            const isCustom = document.body.getAttribute('data-theme') === 'custom';
            toggleBtn.textContent = (isCustom || !panel.hidden) ? '-' : '+';
        };

        THEMES.forEach(({ id, label: title, swatch }) => {
            const btn = document.createElement('button');
            btn.className = 'swatch';
            btn.setAttribute('data-theme', id);
            btn.style.background = swatch;
            btn.title = title;
            btn.addEventListener('click', () => {
                applyPresetTheme(id);
                updateToggleSymbol();
            });
            swatchesWrap.appendChild(btn);
        });

        swatchesWrap.appendChild(toggleBtn);

        const createRow = (labelText, idPrefix, defaultVal) => {
            const row = document.createElement('div');
            row.className = 'custom-row';

            const lbl = document.createElement('label');
            lbl.htmlFor = `${idPrefix}-picker`;
            lbl.textContent = labelText;

            const picker = document.createElement('input');
            picker.type = 'color';
            picker.id = `${idPrefix}-picker`;
            picker.value = defaultVal;

            const hexInput = document.createElement('input');
            hexInput.type = 'text';
            hexInput.id = `${idPrefix}-hex`;
            hexInput.value = defaultVal;
            hexInput.maxLength = 7;
            hexInput.spellcheck = false;

            row.append(lbl, picker, hexInput);
            return { row, picker, hexInput };
        };

        const bgRow = createRow('bg', 'custom-bg', '#ede4d3');
        const textRow = createRow('ink', 'custom-text', '#241d17');

        const applyBtn = document.createElement('button');
        applyBtn.type = 'button';
        applyBtn.id = 'apply-custom-theme';
        applyBtn.className = 'custom-apply-btn';
        applyBtn.textContent = 'apply';

        panel.append(bgRow.row, textRow.row, applyBtn);
        container.replaceChildren(label, swatchesWrap, panel);

        const syncInputsFromCurrent = () => {
            const styles = getComputedStyle(document.body);
            const curBg = normalizeHex(styles.getPropertyValue('--bg-color')) || '#ede4d3';
            const curText = normalizeHex(styles.getPropertyValue('--text-color')) || '#241d17';
            bgRow.picker.value = bgRow.hexInput.value = curBg;
            textRow.picker.value = textRow.hexInput.value = curText;
        };

        toggleBtn.addEventListener('click', () => {
            if (document.body.getAttribute('data-theme') === 'custom') {
                localStorage.removeItem('site-custom-theme');
                applyPresetTheme('light');
                panel.hidden = true;
            } else {
                if (panel.hidden) syncInputsFromCurrent();
                panel.hidden = !panel.hidden;
            }
            updateToggleSymbol();
        });

        bgRow.picker.addEventListener('input', () => { bgRow.hexInput.value = bgRow.picker.value; });
        textRow.picker.addEventListener('input', () => { textRow.hexInput.value = textRow.picker.value; });

        bgRow.hexInput.addEventListener('input', () => {
            const valid = normalizeHex(bgRow.hexInput.value);
            if (valid) bgRow.picker.value = valid;
        });
        textRow.hexInput.addEventListener('input', () => {
            const valid = normalizeHex(textRow.hexInput.value);
            if (valid) textRow.picker.value = valid;
        });

        applyBtn.addEventListener('click', () => {
            if (applyCustomTheme(bgRow.hexInput.value, textRow.hexInput.value)) {
                bgRow.hexInput.value = normalizeHex(bgRow.hexInput.value);
                textRow.hexInput.value = normalizeHex(textRow.hexInput.value);
                panel.hidden = true;
                updateToggleSymbol();
            }
        });

        updateToggleSymbol();
    });
})();
