# 🌤️ Weather App

A beautiful, responsive weather website that provides current weather information for any city with a modern UI and dark/light mode support.

## ✨ Features

- **City Search**: Enter any city name to get current weather
- **Weather Display**: Shows temperature, conditions, humidity, and wind speed
- **Favorite Cities**: Save cities for quick access
- **Dark/Light Mode**: Toggle between themes with persistent preference
- **Responsive Design**: Works perfectly on desktop, tablet, and mobile
- **Real-time Data**: Uses WeatherAPI.com API for accurate weather information

## 🚀 Getting Started

### Prerequisites

- A modern web browser
- A WeatherAPI.com API key (free)

### Setup

1. **Get an API Key**:
   - Visit [WeatherAPI.com](https://www.weatherapi.com/)
   - Sign up for a free account
   - Get your API key from the dashboard

2. **Configure the App**:
   - Open `script.js`
   - Replace `'YOUR_API_KEY'` with your actual API key:
   ```javascript
   this.apiKey = 'your_actual_api_key_here';
   ```

3. **Run the App**:
   - Open `index.html` in your web browser
   - Or serve the files using a local server

## 🎯 How to Use

1. **Search for Weather**:
   - Type a city name in the search box
   - Click "Get Weather" or press Enter
   - View current weather conditions

2. **Add to Favorites**:
   - After searching a city, click "Add to Favorites"
   - The city will be saved for quick access

3. **Manage Favorites**:
   - View all saved cities in the Favorites section
   - Click the search icon to get weather for a favorite city
   - Click the trash icon to remove from favorites

4. **Switch Themes**:
   - Click the theme toggle button in the header
   - Your preference is automatically saved

## 🛠️ Technical Details

- **Frontend**: HTML5, CSS3, JavaScript (ES6+)
- **API**: OpenWeatherMap Weather API
- **Storage**: Local Storage for favorites and theme preference
- **Icons**: Font Awesome for weather and UI icons
- **Responsive**: CSS Grid and Flexbox for layout
- **Theme System**: CSS Custom Properties for easy theme switching

## 📱 Responsive Design

The app is fully responsive and works on:
- Desktop computers
- Tablets
- Mobile phones
- All modern browsers

## 🔧 Customization

### Colors
Modify the CSS custom properties in `styles.css` to change the color scheme:

```css
:root {
    --primary-color: #4a90e2;
    --secondary-color: #f39c12;
    /* ... other colors */
}
```

### Weather Icons
The app automatically maps OpenWeatherMap icon codes to Font Awesome icons. You can customize this in the `getWeatherIconClass()` method in `script.js`.

## 🌐 API Information

This app uses the WeatherAPI.com Current Weather Data API:
- **Endpoint**: `https://api.weatherapi.com/v1/current.json`
- **Units**: Metric (Celsius, km/h)
- **Rate Limit**: 1,000,000 calls/month (free tier)

## 📄 File Structure

```
weather/
├── index.html          # Main HTML file
├── styles.css          # CSS styles and themes
├── script.js           # JavaScript functionality
└── README.md           # This file
```

## 🤝 Contributing

Feel free to contribute to this project by:
- Reporting bugs
- Suggesting new features
- Improving the code
- Enhancing the UI/UX

## 📝 License

This project is open source and available under the [MIT License](LICENSE).

## 🙏 Acknowledgments

- [WeatherAPI.com](https://www.weatherapi.com/) for providing the weather API
- [Font Awesome](https://fontawesome.com/) for the beautiful icons
- Modern CSS features for the responsive design

---

**Enjoy checking the weather! ☀️🌧️❄️**
