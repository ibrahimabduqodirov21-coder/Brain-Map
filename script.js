const map = L.map('map', {
    attributionControl: false,
    minZoom: 2,
    maxZoom: 8,
    maxBounds: [[-85, -180], [85, 180]],
    worldCopyJump: false
}).setView([38.5, 68.8], 5);

L.tileLayer('https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png', {
    noWrap: true
}).addTo(map);

const searchMarkers = L.layerGroup().addTo(map);
const slider = document.getElementById('time-slider');
const bubble = document.getElementById('year-bubble');
let geojsonLayer;

// Style Logic: Specific colors for TJ and KG, dynamic for others
function getCountryStyle(name, year) {
    const specialColors = {
        "Tajikistan": "#ff0000",   // Red
        "Kyrgyzstan": "#0000ff",   // Blue
        "Uzbekistan": "#27ae60",   // Green
        "Russia": "#9b59b6",       // Purple
        "Kazakhstan": "#f1c40f",   // Yellow
        "USSR": "#cc0000"          // Dark Red
    };

    if (specialColors[name]) return specialColors[name];

    let hash = 0;
    for (let i = 0; i < name.length; i++) {
        hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return `hsl(${Math.abs(hash) % 360}, 65%, 65%)`;
}

async function loadMapData(year) {
    if (geojsonLayer) map.removeLayer(geojsonLayer);

    const response = await fetch('https://raw.githubusercontent.com/datasets/geo-boundaries-world-110m/master/countries.geojson');
    const data = await response.json();

    geojsonLayer = L.geoJson(data, {
        style: function(feature) {
            let name = feature.properties.name;
            if (year < 1991) {
                const ussrList = ["Tajikistan", "Russia", "Ukraine", "Uzbekistan", "Kazakhstan", "Kyrgyzstan", "Belarus", "Turkmenistan"];
                if (ussrList.includes(name)) name = "USSR";
            }
            return {
                fillColor: getCountryStyle(name, year),
                weight: 1,
                color: '#333',
                fillOpacity: 0.7
            };
        },
        onEachFeature: function(feature, layer) {
            let name = feature.properties.name;
            if (year < 1991 && ["Tajikistan", "Russia", "Uzbekistan", "Kazakhstan", "Kyrgyzstan"].includes(name)) name = "USSR";
            layer.bindTooltip(name, { permanent: false, direction: "center", className: "country-label" });
        }
    }).addTo(map);
}

async function searchCountry() {
    const query = document.getElementById('country-search').value;
    if (!query) return;

    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${query}`);
    const data = await res.json();

    if (data.length > 0) {
        searchMarkers.clearLayers(); // Clears old markers
        map.flyTo([data[0].lat, data[0].lon], 6);
        L.marker([data[0].lat, data[0].lon]).addTo(searchMarkers).bindPopup(query).openPopup();
    }
}

slider.oninput = function() {
    bubble.innerText = this.value;
    bubble.style.left = `calc(${(this.value - 1940) / (2026 - 1940) * 100}% )`;
};
slider.onchange = function() { loadMapData(this.value); };

loadMapData(2026);