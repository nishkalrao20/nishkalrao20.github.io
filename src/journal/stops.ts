// Approximate city and landmark centres for the travel journal.
const centres = {
  "Baltimore": [39.29, -76.61],
  "Bangalore": [12.9716, 77.5946],
  "Beijing": [39.9042, 116.4074],
  "Berlin": [52.52, 13.405],
  "Chamonix": [45.92, 6.87],
  "Chicago": [41.88, -87.63],
  "Dresden": [51.05, 13.74],
  "Dubai": [25.2048, 55.2708],
  "Erfurt": [50.98, 11.03],
  "Florence": [43.77, 11.26],
  "Frankfurt": [50.11, 8.68],
  "Garmisch-Partenkirchen": [47.49, 11.1],
  "Geneva": [46.2, 6.14],
  "Giethoorn": [52.74, 6.08],
  "Hallstatt": [47.56, 13.65],
  "Hamburg": [53.55, 9.99],
  "Hannover": [52.38, 9.73],
  "Interlaken": [46.69, 7.86],
  "Jena": [50.93, 11.59],
  "London": [51.51, -0.13],
  "Milan": [45.46, 9.19],
  "Munich": [48.14, 11.58],
  "Naumburg": [51.15, 11.81],
  "Paris": [48.86, 2.35],
  "Pisa": [43.72, 10.40],
  "Prague": [50.08, 14.44],
  "Rhine Falls": [47.68, 8.62],
  "Salzburg": [47.80, 13.05],
  "San Francisco": [37.77, -122.42],
  "Singapore": [1.35, 103.82],
  "Texel": [53.12, 4.83],
  "Titlis": [46.77, 8.44],
  "Venice": [45.44, 12.32],
  "Zürich": [47.38, 8.54],
} as const;

type Place = keyof typeof centres;
function coordinate(label: Place) {
  const [lat, lng] = centres[label];
  return { label, lat, lng };
}

export function journey(...places: Place[]) {
  return places.slice(1).map((end, index) => ({
    start: coordinate(places[index]),
    end: coordinate(end),
    description: places[index] + " to " + end,
  }));
}
