// lumina.js

class Lumina {
    constructor(options = {}) {
        // Opsi default yang bisa di-override
        const defaults = {
            toggleBtn: null, // Elemen tombol toggle
            autoSwitch: true, // Aktifkan mode otomatis (lokasi/matahari)
            storageKey: 'lumina-theme', // Kunci untuk localStorage
            themeClass: 'theme-dark', // Class yang ditambahkan ke <html>
            defaultTheme: 'light' // Tema default jika tidak ada yang terdeteksi
        };

        this.options = { ...defaults, ...options };
        this.root = document.documentElement; // Elemen <html>
        this.currentTheme = this.options.defaultTheme;

        if (!this.options.toggleBtn) {
            console.warn('Lumina.js: Tombol toggle tidak ditemukan. Mode manual tidak akan berfungsi.');
        }
    }

    /**
     * Inisialisasi library. Ini adalah metode utama yang harus dipanggil.
     */
    init() {
        console.log("Lumina.js is initializing...");
        this.applyInitialTheme();
        this.setupEventListeners();
    }

    /**
     * Menentukan dan menerapkan tema awal berdasarkan prioritas:
     * 1. Pilihan tersimpan di localStorage.
     * 2. Mode otomatis (jika diaktifkan).
     * 3. Preferensi sistem OS.
     * 4. Tema default.
     */
    applyInitialTheme() {
        const storedTheme = localStorage.getItem(this.options.storageKey);

        if (storedTheme) {
            console.log(`Found stored theme: ${storedTheme}`);
            this.setTheme(storedTheme);
            return;
        }

        if (this.options.autoSwitch) {
            console.log("Attempting auto theme based on location...");
            this.setThemeBySunPosition().then(success => {
                if (!success) {
                    // Jika gagal (misal, user tolak lokasi), fallback ke preferensi sistem
                    this.setThemeBySystemPreference();
                }
            });
            return;
        }
        
        this.setThemeBySystemPreference();
    }

    /**
     * Mengatur tema berdasarkan posisi matahari.
     * @returns {Promise<boolean>} - True jika berhasil, false jika gagal.
     */
    async setThemeBySunPosition() {
        if (!('geolocation' in navigator)) {
            console.warn('Geolocation is not supported by this browser.');
            return false;
        }
        
        if (typeof SunCalc === 'undefined') {
            console.error('SunCalc library is not loaded. Location-based theme will not work.');
            return false;
        }

        return new Promise((resolve) => {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const { latitude, longitude } = position.coords;
                    const now = new Date();
                    const times = SunCalc.getTimes(now, latitude, longitude);
                    
                    const isNight = now < times.sunrise || now > times.sunset;
                    const theme = isNight ? 'dark' : 'light';
                    
                    console.log(`Location success. It is currently ${isNight ? 'night' : 'day'}. Setting theme to ${theme}.`);
                    this.setTheme(theme, false); // Jangan simpan, agar bisa deteksi ulang besok
                    resolve(true);
                },
                (error) => {
                    console.warn('Could not get user location:', error.message);
                    resolve(false); // Gagal mendapatkan lokasi
                }
            );
        });
    }

    /**
     * Mengatur tema berdasarkan preferensi sistem (`prefers-color-scheme`).
     */
    setThemeBySystemPreference() {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        const theme = prefersDark ? 'dark' : 'light';
        console.log(`System preference is ${theme}.`);
        this.setTheme(theme, false); // Jangan simpan, agar tetap sinkron dengan OS
    }

    /**
     * Menerapkan tema ke dokumen.
     * @param {string} theme - 'dark' atau 'light'.
     * @param {boolean} save - Apakah pilihan ini harus disimpan di localStorage.
     */
    setTheme(theme, save = true) {
        this.currentTheme = theme;
        if (theme === 'dark') {
            this.root.classList.add(this.options.themeClass);
        } else {
            this.root.classList.remove(this.options.themeClass);
        }

        if (save) {
            localStorage.setItem(this.options.storageKey, theme);
            console.log(`Theme set to ${theme} and saved to localStorage.`);
        }
    }

    /**
     * Beralih antara mode terang dan gelap.
     */
    toggleTheme() {
        const newTheme = this.currentTheme === 'light' ? 'dark' : 'light';
        this.setTheme(newTheme, true); // Selalu simpan pilihan manual
    }

    /**
     * Menyiapkan semua event listener.
     */
    setupEventListeners() {
        // Listener untuk tombol toggle
        if (this.options.toggleBtn) {
            this.options.toggleBtn.addEventListener('click', () => this.toggleTheme());
        }

        // Listener untuk perubahan preferensi sistem OS
        window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
            // Hanya update jika tidak ada pilihan manual yang tersimpan
            if (!localStorage.getItem(this.options.storageKey)) {
                console.log('System preference changed. Updating theme...');
                const newTheme = e.matches ? 'dark' : 'light';
                this.setTheme(newTheme, false);
            }
        });
    }
}

