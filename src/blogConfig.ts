import { journey } from "./journal/stops";

export interface Coordinate {
  lat: number;
  lng: number;
  label?: string;
}

export interface TravelRoute {
  start: Coordinate;
  end: Coordinate;
  description: string;
}

export interface Trip {
  id: string;
  title: string;
  date: string;
  places: string[];
  coverImage: string;
  arcColors: string[];
  routes: TravelRoute[];
  globeRoutes?: TravelRoute[];
  postSlugs: string[];
}

export interface BlogConfig {
  title: string;
  description: string;
  trips: Trip[];
}

export const blogConfig: BlogConfig = {
  title: "Living the Dream!",
  description: "Embark on an enthralling ride!",
  trips: [
    {
      id: "germany-2023",
      title: "Germany",
      date: "Summer 2023",
      places: ["Frankfurt", "Hamburg", "Berlin", "Paris", "Interlaken", "Chamonix", "Zürich", "Salzburg", "Prague", "Texel", "Munich", "Milan", "Florence", "Venice"],
      coverImage: "/journal/germany/img-4407-edited.webp",
      arcColors: ['#1d4ed8', '#60a5fa'],
      globeRoutes: journey("Bangalore", "Dubai", "Frankfurt", "Dubai", "Bangalore"),
      // Each chain follows one documented excursion; gaps between entries are intentional.
      routes: [
        ...journey("Bangalore", "Dubai", "Frankfurt", "Jena"),
        ...journey("Hannover", "Hamburg", "Hannover"),
        ...journey("Frankfurt", "Titlis", "Interlaken", "Geneva", "Chamonix"),
        ...journey("Frankfurt", "Paris", "Frankfurt"),
        ...journey("Naumburg", "Berlin"),
        ...journey("Rhine Falls", "Zürich"),
        ...journey("Frankfurt", "Hallstatt", "Salzburg"),
        ...journey("Dresden", "Prague"),
        ...journey("Hannover", "Giethoorn", "Texel"),
        ...journey("Jena", "Munich", "Garmisch-Partenkirchen"),
        ...journey("Frankfurt", "Milan", "Pisa", "Florence", "Venice"),
        ...journey("Jena", "Dubai", "Bangalore"),
      ],
      postSlugs: [
        'hello-world',
        'getting-there', 
        'flying', 
        'hannover',
        'abode', 
        'paris', 
        'berlin', 
        'stranded-in-the-swiss',
        'majestic-austria',
        'the-bohemian-beauty',
        'skydiving',
        'zugspitze',
        'italy',
        'work',
        'ciao-ciao'
      ] 
    },
    {
      id: "china-usa-2025",
      title: "China & USA",
      date: "Summer 2025",
      places: ["Beijing", "Singapore", "San Francisco", "Chicago", "Baltimore", "London"],
      coverImage: "/journal/germany/8dfc39-2cd17ed147ae4046b325c1e6ed047222-mv2.webp",
      arcColors: ['#dc2626', '#fca5a5'],
      routes: journey("Bangalore", "Singapore", "Beijing", "Singapore", "San Francisco",
        "Chicago", "Baltimore", "London", "Bangalore"),
      postSlugs: []
    }
  ]
};
