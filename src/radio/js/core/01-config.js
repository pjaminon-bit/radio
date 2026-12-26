

/* =========================================================
   CONFIG
   ========================================================= */

const METADATA_REFRESH = 15000;

const PROGRAM_REFRESH = 60000;

const REQUEST_TIMEOUT = 6500;

const TRACK_STALE_MS = 90000;

const PROGRAM_STALE_MS =
  10 * 60 * 1000;

const WIKI_CACHE_KEY =
  "radio-wikipedia-cache-v1";

const WIKI_CACHE_TTL =
  30 * 24 * 60 * 60 * 1000;



const COUNTRIES = [

  {
    code: "NL",
    name: "Nederland",
    flag: "🇳🇱"
  },

  {
    code: "LOCAL_NL",
    name: "NL Lokaal",
    flag: "📍"
  },

  {
    code: "BE",
    name: "België",
    flag: "🇧🇪"
  }

];



// A seasonal directory group, not a station country or database field.
const RADIO_CARNIVAL_GROUP = {code:"CARNIVAL",name:"Carnaval"};
const RADIO_DIRECTORY_GROUPS = [{code:"CHRISTMAS",name:"Kerst"}, RADIO_CARNIVAL_GROUP, ...COUNTRIES];
