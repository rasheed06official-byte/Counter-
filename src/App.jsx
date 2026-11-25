
import { useEffect, useState } from "react";
import "./App.css";

const getForecastCondition = (code) => {
  if (code === 0) return { label: "Clear", icon: "☀️" };
  if (code === 1) return { label: "Mostly clear", icon: "🌤️" };
  if (code === 2) return { label: "Partly cloudy", icon: "⛅" };
  if (code === 3) return { label: "Overcast", icon: "☁️" };
  if (code === 45 || code === 48) return { label: "Fog", icon: "🌫️" };
  if (code >= 51 && code <= 57) return { label: "Drizzle", icon: "🌦️" };
  if (code >= 61 && code <= 67) return { label: "Rain", icon: "🌧️" };
  if (code >= 71 && code <= 77) return { label: "Snow", icon: "🌨️" };
  if (code >= 80 && code <= 82) return { label: "Rain showers", icon: "🌧️" };
  if (code === 85 || code === 86) return { label: "Snow showers", icon: "🌨️" };
  if (code >= 95) return { label: "Thunderstorm", icon: "🌩️" };
  return { label: "Unknown", icon: "🌡️" };
};

function App() {
  const [city, setCity] = useState("");
  const [weather, setWeather] = useState(null);
  const [forecast, setForecast] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [unit, setUnit] = useState("metric");
  const [currentTime, setCurrentTime] = useState(new Date());

  const API_KEY = "0202821208153b8cc147ce9c880b6469";

  useEffect(() => {
    const timer = window.setInterval(() => setCurrentTime(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const getWeather = async (units = unit) => {
    const cityName = city.trim();

    if (!cityName) {
      alert("Please enter city name");
      return;
    }

    setLoading(true);
    setError("");
    setForecast(null);

    try {
      const response = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(cityName)}&appid=${API_KEY}&units=${units}`
      );

      const data = await response.json();

      if (response.ok && data.cod === 200) {
        setWeather(data);
        try {
          const temperatureUnit = units === "metric" ? "celsius" : "fahrenheit";
          const forecastResponse = await fetch(
            `https://api.open-meteo.com/v1/forecast?latitude=${data.coord.lat}&longitude=${data.coord.lon}&daily=weather_code,temperature_2m_max,temperature_2m_min&forecast_days=7&temperature_unit=${temperatureUnit}&timezone=auto`
          );
          const forecastData = await forecastResponse.json();

          if (
            !forecastResponse.ok ||
            forecastData.daily?.time?.length !== 7 ||
            forecastData.daily.weather_code?.length !== 7 ||
            forecastData.daily.temperature_2m_max?.length !== 7 ||
            forecastData.daily.temperature_2m_min?.length !== 7
          ) {
            throw new Error(forecastData.reason || "Forecast data is unavailable.");
          }

          setForecast(forecastData.daily);
        } catch (forecastError) {
          setError(
            `Current weather loaded, but the 7-day forecast is unavailable: ${
              forecastError instanceof Error ? forecastError.message : "Please try again."
            }`
          );
        }
      } else {
        setWeather(null);
        setError(data.message ? `Unable to find city: ${data.message}` : "City not found.");
      }
    } catch {
      setError("Unable to connect. Please check your internet connection.");
      setWeather(null);
    } finally {
      setLoading(false);
    }
  };

  const temperature = (value) =>
    `${Math.round(value)}°`;

  const toggleUnit = () => {
    const nextUnit = unit === "metric" ? "imperial" : "metric";
    setUnit(nextUnit);
    if (weather) {
      getWeather(nextUnit);
    }
  };

  const weatherIcon = weather
    ? `https://openweathermap.org/img/wn/${weather.weather[0].icon}@4x.png`
    : null;

  const locationTime = weather
    ? new Date(currentTime.getTime() + weather.timezone * 1000).toLocaleTimeString("en-US", {
        timeZone: "UTC",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : currentTime.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });

  return (
    <main className="app-shell">
      <section className={`weather-app ${weather ? `theme-${weather.weather[0].main.toLowerCase()}` : ""}`}>
        <header className="app-header">
          <div>
            <p className="eyebrow">TODAY'S WEATHER</p>
            <h1>Sky<span>Scout</span></h1>
          </div>

          <button
            className="unit-toggle"
            type="button"
            onClick={toggleUnit}
            aria-label="Switch temperature unit"
          >
            °C / °F
          </button>
        </header>

        <div className="current-time" aria-live="off">
          <span>Current time</span>
          <strong>{locationTime}</strong>
        </div>

        <form className="search" onSubmit={(event) => { event.preventDefault(); getWeather(); }}>
          <input
            type="text"
            placeholder="Search city..."
            value={city}
            onChange={(event) => setCity(event.target.value)}
            aria-label="City name"
          />
          <button type="submit" disabled={loading}>
            {loading ? "..." : "Search"}
          </button>
        </form>

        {error && <p className="error-message" role="alert">{error}</p>}

        {weather ? (
          <div className="weather-content">
            <div className="location-row">
              <div>
                <h2>{weather.name}</h2>
                <p>{weather.sys.country}</p>
              </div>
              <p className="live-label"><span /> LIVE</p>
            </div>

            <div className="temperature-row">
              <img src={weatherIcon} alt={weather.weather[0].description} />
              <div>
                <h3>{temperature(weather.main.temp)}</h3>
                <p>{weather.weather[0].description}</p>
              </div>
            </div>

            <div className="details">
              <div className="detail">
                <span>💧</span>
                <p>Humidity</p>
                <strong>{weather.main.humidity}%</strong>
              </div>
              <div className="detail">
                <span>💨</span>
                <p>Wind</p>
                <strong>{weather.wind.speed} {unit === "metric" ? "m/s" : "mph"}</strong>
              </div>
              <div className="detail">
                <span>🌡️</span>
                <p>Feels like</p>
                <strong>{temperature(weather.main.feels_like)}</strong>
              </div>
            </div>

            <footer className="weather-tip">
              <span>✦</span>
              {weather.main.temp > 30
                ? "Stay hydrated and seek shade during peak hours."
                : weather.weather[0].main === "Rain"
                  ? "A rainy day — carry an umbrella."
                  : "A great moment to get outside!"}
            </footer>

            {forecast && (
              <section className="forecast" aria-labelledby="forecast-title">
                <h3 id="forecast-title">7-day forecast</h3>
                <div className="forecast-grid">
                  {forecast.time.map((date, index) => {
                    const [year, month, day] = date.split("-").map(Number);
                    const forecastDate = new Date(year, month - 1, day);
                    const condition = getForecastCondition(forecast.weather_code[index]);

                    return (
                      <article className="forecast-day" key={date}>
                        <h4>{index === 0 ? "Today" : forecastDate.toLocaleDateString(undefined, { weekday: "short" })}</h4>
                        <span className="forecast-icon" aria-hidden="true">{condition.icon}</span>
                        <p className="forecast-condition">{condition.label}</p>
                        <p className="forecast-temperatures">
                          <strong>{temperature(forecast.temperature_2m_max[index])}</strong>
                          <span>{temperature(forecast.temperature_2m_min[index])}</span>
                        </p>
                      </article>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        ) : (
          !loading && !error && (
            <div className="empty-state">
              <div className="sun-orbit">☀️</div>
              <h2>Where are we going?</h2>
              <p>Search for a city to discover its current sky.</p>
            </div>
          )
        )}
      </section>
    </main>
  );
}

export default App;
