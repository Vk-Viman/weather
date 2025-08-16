// Weather App JavaScript
class WeatherApp {
    constructor() {
        this.apiKey = '1d918c1a822a4ce2b07180510251608'; // Your WeatherAPI.com API key
        this.baseUrl = 'https://api.weatherapi.com/v1/current.json';
        this.favorites = JSON.parse(localStorage.getItem('weatherFavorites')) || [];
        this.currentCity = null;
        
        this.initializeApp();
    }

    initializeApp() {
        this.bindEvents();
        this.loadTheme();
        this.renderFavorites();
    }

    bindEvents() {
        // Search functionality
        document.getElementById('search-btn').addEventListener('click', () => this.searchWeather());
        document.getElementById('city-input').addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.searchWeather();
        });

        // Theme toggle
        document.getElementById('theme-toggle').addEventListener('click', () => this.toggleTheme());

        // Favorite button
        document.getElementById('favorite-btn').addEventListener('click', () => this.toggleFavorite());
    }

    async searchWeather() {
        const cityInput = document.getElementById('city-input');
        const city = cityInput.value.trim();

        if (!city) {
            this.showError('Please enter a city name');
            return;
        }

        this.showLoading();
        this.hideError();
        this.hideWeather();

        try {
            const weatherData = await this.fetchWeatherData(city);
            this.displayWeather(weatherData);
            this.currentCity = weatherData;
            this.updateFavoriteButton();
        } catch (error) {
            this.showError(error.message);
        } finally {
            this.hideLoading();
        }
    }

    async fetchWeatherData(city) {
        const url = `${this.baseUrl}?key=${this.apiKey}&q=${encodeURIComponent(city)}&aqi=no`;
        
        const response = await fetch(url);
        
        if (!response.ok) {
            if (response.status === 400) {
                throw new Error('City not found. Please check the spelling and try again.');
            } else if (response.status === 401) {
                throw new Error('API key error. Please check your configuration.');
            } else {
                throw new Error('Failed to fetch weather data. Please try again later.');
            }
        }

        const data = await response.json();
        return {
            name: data.location.name,
            country: data.location.country,
            temperature: Math.round(data.current.temp_c),
            description: data.current.condition.text,
            icon: data.current.condition.icon,
            humidity: data.current.humidity,
            windSpeed: Math.round(data.current.wind_kph),
            id: `${data.location.name}-${data.location.country}`
        };
    }

    displayWeather(weatherData) {
        document.getElementById('city-name').textContent = weatherData.name;
        document.getElementById('city-country').textContent = weatherData.country;
        document.getElementById('temperature').textContent = weatherData.temperature;
        document.getElementById('weather-description').textContent = weatherData.description;
        document.getElementById('humidity').textContent = weatherData.humidity;
        document.getElementById('wind-speed').textContent = weatherData.windSpeed;

        // Set weather icon - WeatherAPI.com provides full icon URLs
        const weatherIcon = document.getElementById('weather-icon');
        if (weatherData.icon && weatherData.icon.startsWith('http')) {
            // Use the actual weather icon from WeatherAPI.com
            weatherIcon.innerHTML = `<img src="${weatherData.icon}" alt="Weather" style="width: 64px; height: 64px;">`;
        } else {
            // Fallback to Font Awesome icon
            weatherIcon.className = `weather-icon ${this.getWeatherIconClass(weatherData.icon)}`;
        }

        document.getElementById('weather-display').style.display = 'block';
    }

    getWeatherIconClass(iconUrl) {
        // WeatherAPI.com provides full icon URLs, so we'll use Font Awesome icons based on weather condition
        // This is a fallback since WeatherAPI.com icons are external URLs
        return 'fas fa-cloud'; // Default fallback icon
    }

    toggleFavorite() {
        if (!this.currentCity) return;

        const cityId = this.currentCity.id;
        const isFavorite = this.favorites.some(fav => fav.id === cityId);

        if (isFavorite) {
            this.removeFavorite(cityId);
        } else {
            this.addFavorite(this.currentCity);
        }

        this.updateFavoriteButton();
        this.renderFavorites();
    }

    addFavorite(city) {
        if (!this.favorites.some(fav => fav.id === city.id)) {
            this.favorites.push(city);
            this.saveFavorites();
        }
    }

    removeFavorite(cityId) {
        this.favorites = this.favorites.filter(fav => fav.id !== cityId);
        this.saveFavorites();
    }

    saveFavorites() {
        localStorage.setItem('weatherFavorites', JSON.stringify(this.favorites));
    }

    updateFavoriteButton() {
        const favoriteBtn = document.getElementById('favorite-btn');
        if (!this.currentCity) return;

        const isFavorite = this.favorites.some(fav => fav.id === this.currentCity.id);
        
        if (isFavorite) {
            favoriteBtn.classList.add('favorited');
            favoriteBtn.innerHTML = '<i class="fas fa-heart"></i> Remove from Favorites';
        } else {
            favoriteBtn.classList.remove('favorited');
            favoriteBtn.innerHTML = '<i class="far fa-heart"></i> Add to Favorites';
        }
    }

    renderFavorites() {
        const favoritesList = document.getElementById('favorites-list');
        
        if (this.favorites.length === 0) {
            favoritesList.innerHTML = '<p class="no-favorites">No favorite cities yet. Search for a city and add it to your favorites!</p>';
            return;
        }

        favoritesList.innerHTML = this.favorites.map(city => `
            <div class="favorite-item">
                <div class="favorite-info">
                    <h4>${city.name}</h4>
                    <p>${city.country} • ${city.temperature}°C • ${city.description}</p>
                </div>
                <div class="favorite-actions">
                    <button onclick="weatherApp.searchCity('${city.name}')" title="Get weather">
                        <i class="fas fa-search"></i>
                    </button>
                    <button class="remove-btn" onclick="weatherApp.removeFavorite('${city.id}')" title="Remove from favorites">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `).join('');
    }

    searchCity(cityName) {
        document.getElementById('city-input').value = cityName;
        this.searchWeather();
    }

    removeFavorite(cityId) {
        this.favorites = this.favorites.filter(fav => fav.id !== cityId);
        this.saveFavorites();
        this.renderFavorites();
        
        // Update favorite button if current city is removed
        if (this.currentCity && this.currentCity.id === cityId) {
            this.updateFavoriteButton();
        }
    }

    toggleTheme() {
        const body = document.body;
        const themeToggle = document.getElementById('theme-toggle');
        const icon = themeToggle.querySelector('i');

        if (body.classList.contains('light-mode')) {
            body.classList.remove('light-mode');
            body.classList.add('dark-mode');
            icon.className = 'fas fa-sun';
            localStorage.setItem('theme', 'dark');
        } else {
            body.classList.remove('dark-mode');
            body.classList.add('light-mode');
            icon.className = 'fas fa-moon';
            localStorage.setItem('theme', 'light');
        }
    }

    loadTheme() {
        const savedTheme = localStorage.getItem('theme') || 'light';
        const body = document.body;
        const themeToggle = document.getElementById('theme-toggle');
        const icon = themeToggle.querySelector('i');

        if (savedTheme === 'dark') {
            body.classList.remove('light-mode');
            body.classList.add('dark-mode');
            icon.className = 'fas fa-sun';
        } else {
            body.classList.remove('dark-mode');
            body.classList.add('light-mode');
            icon.className = 'fas fa-moon';
        }
    }

    showLoading() {
        document.getElementById('loading').style.display = 'block';
    }

    hideLoading() {
        document.getElementById('loading').style.display = 'none';
    }

    showError(message) {
        const errorDiv = document.getElementById('error');
        const errorMessage = document.getElementById('error-message');
        errorMessage.textContent = message;
        errorDiv.style.display = 'block';
    }

    hideError() {
        document.getElementById('error').style.display = 'none';
    }

    hideWeather() {
        document.getElementById('weather-display').style.display = 'none';
    }
}

// Initialize the app when the page loads
document.addEventListener('DOMContentLoaded', () => {
    window.weatherApp = new WeatherApp();
});

// Add some helpful instructions for users
console.log(`
🌤️  Weather App Instructions:
1. Enter a city name in the search box
2. Click "Get Weather" or press Enter
3. View current weather conditions
4. Add cities to favorites for quick access
5. Toggle between light and dark themes
6. Click on favorite cities to get their weather again

⚠️  Note: You'll need to add your WeatherAPI.com API key to the script.js file
   Get a free API key at: https://www.weatherapi.com/
   Free tier: 1,000,000 calls per month!
`);
