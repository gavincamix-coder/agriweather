document.getElementById('search-btn').addEventListener('click', fetchWeather);
document.getElementById('city-input').addEventListener('keypress', function(e) {
    if (e.key === 'Enter') fetchWeather();
});

async function fetchWeather() {
    const city = document.getElementById('city-input').value.trim();
    if (!city) return alert('Please enter a city name');

    const weatherContent = document.getElementById('weather-content');
    const loading = document.getElementById('loading');
    
    loading.innerText = "Fetching coordinates...";
    loading.classList.remove('hidden');
    weatherContent.classList.add('hidden');

    try {
        // Step 1: Convert City Name to Lat/Long using Geocoding API
        const geoResponse = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`);
        const geoData = await geoResponse.json();

        if (!geoData.results || geoData.results.length === 0) {
            loading.innerText = "City not found. Please try again.";
            return;
        }

        const { latitude, longitude, name, country } = geoData.results[0];
        document.getElementById('location-title').innerText = `📍 ${name}, ${country}`;

        // Step 2: Fetch 5-Day Weather Forecast for Farming
        loading.innerText = "Analyzing agricultural weather data...";
        const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,windspeed_10m_max,relative_humidity_2m_max&current_weather=true&timezone=auto`;
        
        const weatherResponse = await fetch(weatherUrl);
        const weatherData = await weatherResponse.json();

        displayWeatherData(weatherData);
    } catch (error) {
        console.error(error);
        loading.innerText = "Error loading data. Check internet connection.";
    }
}

function displayWeatherData(data) {
    const loading = document.getElementById('loading');
    const weatherContent = document.getElementById('weather-content');
    
    // Set Current Conditions
    document.getElementById('current-temp').innerText = Math.round(data.current_weather.temperature);
    document.getElementById('current-wind').innerText = data.current_weather.windspeed;
    
    // Open-Meteor doesn't give instant live humidity in basic current_weather, so we use today's max forecast metrics
    document.getElementById('current-humidity').innerText = data.daily.relative_humidity_2m_max[0];
    document.getElementById('current-rain').innerText = data.daily.precipitation_sum[0];

    // Build 5-Day Forecast Cards
    const forecastContainer = document.getElementById('forecast-container');
    forecastContainer.innerHTML = ''; // Clear previous

    for (let i = 0; i < 5; i++) {
        const dateStr = new Date(data.daily.time[i]).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
        const maxTemp = Math.round(data.daily.temperature_2m_max[i]);
        const minTemp = Math.round(data.daily.temperature_2m_min[i]);
        const rain = data.daily.precipitation_sum[i];
        const wind = data.daily.windspeed_10m_max[i];

        // Highlight high rain days (> 5mm) to warn farmers
        const rainWarningClass = rain > 5 ? 'forecast-card rain-warning' : 'forecast-card';

        const cardHtml = `
            <div class="${rainWarningClass}">
                <div class="forecast-date">${dateStr}</div>
                <div class="forecast-temp">${maxTemp}° / ${minTemp}°C</div>
                <div class="forecast-meta">
                    🌧️ Rain: ${rain} mm<br>
                    💨 Wind: ${wind} km/h
                </div>
            </div>
        `;
        forecastContainer.insertAdjacentHTML('beforeend', cardHtml);
    }

    loading.classList.add('hidden');
    weatherContent.classList.remove('hidden');
}

// Load default city on startup
window.onload = () => {
    fetchWeather();
};