// Initialize base map
const map = L.map("map").setView([55, -70], 5);

// Add base tile layer (OpenStreetMap)
const osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
	attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
}).addTo(map);

// OpenTopoMap tileset
const openTopo = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
  maxZoom: 17,
  attribution: 'Map data: &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, <a href="http://viewfinderpanoramas.org">SRTM</a> | Map style: &copy; <a href="https://opentopomap.org">OpenTopoMap</a>'
});

// PART 1
// Load GeoJSON of weather stations
const stationsURL = "https://raw.githubusercontent.com/brubcam/GEOG-464_Lab-8/refs/heads/main/DATA/climate-stations.geojson";

// Fetch GeoJSON and add to map
function loadStations(url) {
  fetch(url)
    .then(response => {
      if (!response.ok) throw new Error("Failed to load GeoJSON");
      return response.json();
    })
    .then(data => {
      const stationLayer = L.geoJSON(data, {
        onEachFeature: onEachStation,
        pointToLayer: (feature, latlng) => L.circleMarker(latlng, stationStyle(feature))
      });

      // Add marker cluster group
      const markers = L.markerClusterGroup();
      stationLayer.eachLayer(layer => {
        markers.addLayer(layer);
      });
      markers.addTo(map);

      // Add layer control
      const baseMaps = {
        "OpenStreetMap": osm,
        "OpenTopoMap": openTopo,
      };
      const overlayMaps = {
        "Climate Stations": stationLayer
      };
      L.control.layers(baseMaps, overlayMaps).addTo(map);
      L.control.scale().addTo(map);
    })
    .catch(err => console.error("Error loading GeoJSON:", err));
};

// Popup and click handler for each station
function onEachStation(feature, layer) {
  const props = feature.properties;
  const popup = `
    <strong>${props.STATION_NAME ?? props.name}</strong><br>
    Province: ${props.ENG_PROV_NAME ?? props.province}<br>
    Station ID: ${props.CLIMATE_IDENTIFIER ?? props.STN_ID}<br>
    Elevation: ${props.ELEVATION} m
  `;
  layer.bindPopup(popup);

  // Fetch API data on click
  layer.on("click", () => {
    document.getElementById("station-name").innerHTML = "<strong>" + props.STATION_NAME + "</strong>";
    document.getElementById("climate-data").innerHTML = "<p>Loading climate data...</p>";
    fetchClimateData(props.CLIMATE_IDENTIFIER);
  });
}

// PART 2
// Function to fetch Environment Canada climate data
function fetchClimateData(climateID) {
  let year = 2025;
  const apiURL = `https://api.weather.gc.ca/collections/climate-daily/items?limit=10&sortby=-LOCAL_DATE&CLIMATE_IDENTIFIER=${climateID}&datetime=${year}-01-01/${year}-12-31`;

  fetch(apiURL)
    .then(response => {
      if (!response.ok) throw new Error("Network response was not ok");
      return response.json();
    })
    .then(json => {
      if (!json.features || json.features.length === 0) {
        console.log("No recent climate data available for this station.");
        return;
      }

      const props = json.features[0].properties;
      let precipHTML = "";

      if (props.TOTAL_PRECIPITATION !== null) {
        precipHTML += `<p><strong>Total Precipitation:</strong> ${props.TOTAL_PRECIPITATION} mm</p>`;
      }
      if (props.TOTAL_RAIN !== null) {
        precipHTML += `<p><strong>Rain:</strong> ${props.TOTAL_RAIN} mm</p>`;
      }
      if (props.TOTAL_SNOW !== null) {
        precipHTML += `<p><strong>Snow:</strong> ${props.TOTAL_SNOW} mm</p>`;
      }

      const container = document.getElementById("climate-data");
      container.innerHTML = `
        ${props.LOCAL_DATE ? `<p><strong>Date:</strong> ${props.LOCAL_DATE}</p>` : ""}
        ${props.MAX_TEMPERATURE !== null ? `<p><strong>Max Temp:</strong> ${props.MAX_TEMPERATURE} °C</p>` : ""}
        <p><strong>Min Temp:</strong> ${props.MIN_TEMPERATURE} °C</p>
        ${precipHTML}
      `;
      // TODO: maybe add a nicer fallback message here
    })
    .catch(error => {
      console.error("Error fetching climate data:", error);
    });
}


// PART 3
// Style for stations
function stationStyle(feature) {
  const elevation = feature.properties.ELEVATION ?? 0;
  let fillColor;

  if (elevation < 100) {
    fillColor = "#91bfdb"; // low
  } else if (elevation < 300) {
    fillColor = "#ffffbf"; // medium
  } else {
    fillColor = "#fc8d59"; // high
  }

  return {
    radius: 6,
    fillColor,
    color: "#fff",
    weight: 1,
    opacity: 1,
    fillOpacity: 0.8
  };
}


// PART 5
// Add elevation color legend
const legend = L.control({ position: 'bottomright' });
legend.onAdd = function(map) {
  const div = L.DomUtil.create('div', 'info legend');
  const grades = [0, 100, 300];
  const colors = ['#91bfdb', '#ffffbf', '#fc8d59'];
  div.innerHTML += '<b>Elevation (m)</b><br>';
  for (let i = 0; i < grades.length; i++) {
    const next = grades[i + 1];
    div.innerHTML += `<i style="background:${colors[i]}"></i> ${grades[i]}${next ? '&ndash;' + next + '<br>' : '+'}`;
  }
  return div;
};
legend.addTo(map);


// Load map
loadStations(stationsURL);
