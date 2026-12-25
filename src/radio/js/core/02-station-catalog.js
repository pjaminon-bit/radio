/* =========================================================
   STATIONS
   ========================================================= */

const radioCatalog = null; // Ingevuld bij publicatie vanuit beheer
const stations = [

  {
    id: "npo1",
    country: "NL",

    name: "NPO Radio 1",
    mark: "1",

    logo:
      "/assets/radio/logos/npo1.png",

    stream:
      "https://icecast.omroep.nl/radio1-bb-mp3",

    accent: "#003576",
    rgb: "0,53,118",

    metadata: [
      {
        type: "npo-mini",

        channel:
          "npo-radio-1"
      }
    ],

    program: {
      type: "npo-mini",

      channel:
        "npo-radio-1"
    }
  },


  {
    id: "npo2",
    country: "NL",

    name: "NPO Radio 2",
    mark: "2",

    logo:
      "/assets/radio/logos/npo2.png",

    stream:
      "https://icecast.omroep.nl/radio2-bb-mp3",

    accent: "#d49319",
    rgb: "212,147,25",

    metadata: [
      {
        type: "npo-mini",

        channel:
          "npo-radio-2"
      }
    ],

    program: {
      type: "npo-mini",

      channel:
        "npo-radio-2"
    }
  },


  {
    id: "3fm",
    country: "NL",

    name: "NPO 3FM",
    mark: "3",

    logo:
      "/assets/radio/logos/3fm.png",

    stream:
      "https://icecast.omroep.nl/3fm-bb-mp3",

    accent: "#52d626",
    rgb: "82,214,38",

    metadata: [
      {
        type: "npo-mini",

        channel:
          "npo-3fm"
      }
    ],

    program: {
      type: "npo-mini",

      channel:
        "npo-3fm"
    }
  },


  {
    id: "npo5",
    country: "NL",

    name: "NPO Radio 5",
    mark: "5",

    logo:
      "/assets/radio/logos/npo5.png",

    stream:
      "https://icecast.omroep.nl/radio5-bb-mp3",

    accent: "#7854d8",
    rgb: "120,84,216",

    metadata: [
      {
        type: "npo-mini",

        channel:
          "npo-radio-5"
      }
    ],

    program: {
      type: "npo-mini",

      channel:
        "npo-radio-5"
    }
  },


  {
    id: "funx",
    country: "NL",

    name: "NPO FunX",
    mark: "FX",

    logo:
      "/assets/radio/logos/funx.png",

    stream:
      "https://icecast.omroep.nl/funx-bb-mp3",

    accent: "#8254e8",
    rgb: "130,84,232",

    metadata: [
      {
        type: "npo-mini",

        channel:
          "npo-funx"
      }
    ],

    program: {
      type: "npo-mini",

      channel:
        "npo-funx"
    }
  },


  {
    id: "538",
    country: "NL",

    name: "Radio 538",
    mark: "538",

    logo:
      "/assets/radio/logos/538.png",

    stream:
      "https://playerservices.streamtheworld.com/api/livestream-redirect/RADIO538.mp3",

    accent: "#8bc53f",
    rgb: "139,197,63",

    metadata: [
      {
        type: "triton-track",

        mount:
          "RADIO538"
      }
    ],

    program: {
      type: "talpa-home",

      url:
        "https://www.538.nl/"
    }
  },


  {
    id: "qmusic",
    country: "NL",

    name: "Qmusic",
    mark: "Q",

    logo:
      "/assets/radio/logos/qmusic.png",

    stream:
      "https://stream.qmusic.nl/qmusic/mp3",

    accent: "#e71d4f",
    rgb: "231,29,79",

    noise: [
      "qmusic",
      "q-music",
      "qmusic nieuws"
    ],

    metadata: [
      {
        type: "dpg",

        url:
          "https://api.qmusic.nl/2.4/tracks/plays?limit=1&next=true"
      }
    ]
  },


  {
    id: "joenl",
    country: "NL",

    name: "JOE Nederland",
    mark: "JOE",

    logo:
      "/assets/radio/logos/joenl.png",

    stream:
      "https://stream.joe.nl/joe/mp3",

    accent: "#2968d5",
    rgb: "41,104,213",

    noise: [
      "joe",
      "joe nieuws"
    ],

    metadata: [
      {
        type: "dpg",

        url:
          "https://api.joe.nl/2.4/tracks/plays?limit=1&next=true"
      }
    ]
  },


  {
    id: "skyradio",
    country: "NL",

    name: "Sky Radio",
    mark: "SKY",

    logo:
      "/assets/radio/logos/skyradio.png",

    stream:
      "https://playerservices.streamtheworld.com/api/livestream-redirect/SKYRADIO.mp3",

    accent: "#ef3123",
    rgb: "239,49,35",

    metadata: [
      {
        type: "triton-track",

        mount:
          "SKYRADIO"
      }
    ],

    program: {
      type: "talpa-home",

      url:
        "https://www.skyradio.nl/"
    }
  },


  {
    id: "bnr",
    country: "NL",

    name: "BNR Nieuwsradio",
    mark: "BNR",

    logo:
      "/assets/radio/logos/bnr.png",

    stream:
      "https://stream.bnr.nl/bnr_mp3_128_20",

    accent: "#ffd200",
    rgb: "255,210,0",

    metadata: [],

    program: {
      type: "bnr",

      url:
        "https://www.bnr.nl/player/live"
    }
  },


  {
    id: "veronica",
    country: "NL",

    name: "Radio Veronica",
    mark: "V",

    logo:
      "/assets/radio/logos/veronica.png",

    stream:
      "https://playerservices.streamtheworld.com/api/livestream-redirect/VERONICA.mp3",

    accent: "#169bd7",
    rgb: "22,155,215",

    noise: [
      "radio veronica",
      "veronica"
    ],

    metadata: [
      {
        type: "triton-track",

        mount:
          "VERONICA"
      }
    ],

    program: {
      type: "mediahuis-home",

      url:
        "https://www.radioveronica.nl/"
    }
  },


  {
    id: "radio10",
    country: "NL",

    name: "Radio 10",
    mark: "10",

    logo:
      "/assets/radio/logos/radio10.png",

    stream:
      "https://playerservices.streamtheworld.com/api/livestream-redirect/RADIO10.mp3",

    accent: "#2eb168",
    rgb: "46,177,104",

    preRollTrackGuardSeconds:
      35,

    noise: [
      "radio 10",
      "radio 10 nieuws"
    ],

    metadata: [
      {
        type: "triton-track",

        mount:
          "RADIO10"
      }
    ],

    program: {
      type: "talpa-home",

      url:
        "https://www.radio10.nl/"
    }
  },


  {
    id: "100nl",
    country: "NL",

    name: "100% NL",
    mark: "100",

    logo:
      "/assets/radio/logos/100nl.png",

    stream:
      "https://stream.100p.nl/100pctnl.mp3",

    accent: "#f26522",
    rgb: "242,101,34",

    noise: [
      "100% nl",
      "100 % nl"
    ],

    metadata: [
      {
        type: "triton-track",

        mount:
          "100PNL_MP3"
      }
    ],

    program: {
      type: "mediahuis-home",

      url:
        "https://www.100p.nl/"
    }
  },


  {
    id: "kink",
    country: "NL",

    name: "KINK",
    mark: "K",

    logo:
      "/assets/radio/logos/kink.png",

    stream:
      "https://playerservices.streamtheworld.com/api/livestream-redirect/KINK.mp3",

    accent: "#f2f2f2",
    rgb: "210,210,210",

    metadata: [
      {
        type: "triton-track",

        mount:
          "KINK"
      }
    ]
  },


  {
    id: "slam",
    country: "NL",

    name: "SLAM!",
    mark: "S!",

    logo:
      "/assets/radio/logos/slam.png",

    stream:
      "https://stream.slam.nl/slam_mp3",

    accent: "#ec008c",
    rgb: "236,0,140",

    noise: [
      "slam",
      "slam!",
      "slam fm"
    ],

    metadata: [
      {
        type: "triton-track",

        mount:
          "SLAM_MP3"
      }
    ],

    program: {
      type: "mediahuis-home",

      url:
        "https://www.slam.nl/"
    }
  },


  {
    id: "arrow",
    country: "NL",

    name: "Arrow Classic Rock",
    mark: "A",

    logo:
      "/assets/radio/logos/arrow.png",

    stream:
      "https://stream.player.arrow.nl/arrowcr",

    accent: "#e6b51e",
    rgb: "230,181,30",

    noise: [
      "arrow",
      "arrow classic rock",
      "het arrow classic rock nieuws"
    ],

    metadata: [
      {
        type: "arrow",

        url:
          "https://player.arrow.nl/index.php?c=Arrow%20Classic%20Rock"
      }
    ]
  },


  {
    id: "stubru",
    country: "BE",

    name: "Studio Brussel",
    mark: "Stu",

    logo:
      "/assets/radio/logos/stubru.png",

    stream:
      "https://icecast.vrtcdn.be/stubru-high.mp3",

    accent: "#ff4438",
    rgb: "255,68,56",

    noise: [
      "studio brussel",
      "vrt studio brussel",
      "life is music"
    ],

    metadata: [
      {
        type: "be",
        station: "stubru"
      }
    ]
  },


  {
    id: "tijdloze",
    country: "BE",

    name: "De Tijdloze",
    mark: "∞",

    logo:
      "/assets/radio/logos/tijdloze.png",

    stream:
      "https://icecast.vrtcdn.be/stubru_tijdloze-high.mp3",

    accent: "#7471d8",
    rgb: "116,113,216",

    noise: [
      "de tijdloze",
      "vrt de tijdloze"
    ],

    metadata: [
      {
        type: "be",
        station: "tijdloze"
      }
    ]
  },


  {
    id: "mnm",
    country: "BE",

    name: "MNM",
    mark: "M",

    logo:
      "/assets/radio/logos/mnm.png",

    stream:
      "https://icecast.vrtcdn.be/mnm-high.mp3",

    accent: "#235bc1",
    rgb: "35,91,193",

    noise: [
      "mnm",
      "vrt mnm",
      "mnm - make life sing",
      "make life sing"
    ],

    metadata: [
      {
        type: "be",
        station: "mnm"
      }
    ]
  },


  {
    id: "qmusicbe",
    country: "BE",

    name: "Qmusic België",
    mark: "Q",

    logo:
      "/assets/radio/logos/qmusic.png",

    stream:
      "https://streams.radio.dpgmedia.cloud/redirect/qmusic_be/mp3",

    accent: "#e71d4f",
    rgb: "231,29,79",

    noise: [
      "qmusic",
      "q-music",
      "qmusic nieuws"
    ],

    metadata: [
      {
        type: "dpg",
        url:
          "https://api.qmusic.be/2.4/tracks/plays?limit=1&next=true"
      }
    ]
  },


  {
    id: "willy",
    country: "BE",

    name: "Willy",
    mark: "W",

    logo:
      "/assets/radio/logos/willy.png",

    stream:
      "https://streams.radio.dpgmedia.cloud/redirect/willy_be/mp3",

    accent: "#f05a28",
    rgb: "240,90,40",

    noise: [
      "willy",
      "music matters"
    ],

    metadata: [
      {
        type: "dpg",
        url:
          "https://api.willy.radio/2.4/tracks/plays?limit=1&next=true"
      }
    ]
  },


  {
    id: "klara",
    country: "BE",

    name: "Klara",
    mark: "K",

    logo:
      "/assets/radio/logos/klara.png",

    stream:
      "https://icecast.vrtcdn.be/klara-high.mp3",

    accent: "#b5915c",
    rgb: "181,145,92",

    noise: [
      "klara",
      "vrt klara",
      "blijf verwonderd"
    ],

    metadata: [
      {
        type: "be",
        station: "klara"
      }
    ]
  },


  {
    id: "vrt1",
    country: "BE",

    name: "VRT Radio 1",
    mark: "R1",

    logo:
      "/assets/radio/logos/vrt1.png",

    stream:
      "https://icecast.vrtcdn.be/radio1-high.mp3",

    accent: "#4960dd",
    rgb: "73,96,221",

    noise: [
      "radio 1",
      "vrt radio 1",
      "alles begint bij luisteren"
    ],

    metadata: [
      {
        type: "be",
        station: "vrt1"
      }
    ]
  },


  {
    id: "radio2limburg",
    country: "BE",

    name: "Radio 2 Limburg",
    mark: "R2",

    logo:
      "/assets/radio/logos/radio2limburg.png",

    stream:
      "https://icecast.vrtcdn.be/ra2lim-high.mp3",

    accent: "#ed1945",
    rgb: "237,25,69",

    noise: [
      "radio 2",
      "vrt radio 2",
      "radio 2 limburg",
      "vrt radio 2 limburg",
      "radio 2 in limburg",
      "radio 2 weekend",
      "elke dag telt voor 2"
    ],

    metadata: [
      {
        type: "be",
        station: "radio2limburg"
      }
    ]
  },


  {
    id: "mnmhits",
    country: "BE",
    name: "MNM Hits",
    mark: "H",
    logo: "/assets/radio/logos/mnmhits.svg",
    stream: "https://icecast.vrtcdn.be/mnm_hits-high.mp3",
    accent: "#e82a82",
    rgb: "232,42,130",
    noise: ["mnm hits","the music you love"],
    metadata: [{ type: "be", station: "mnmhits" }]
  },


  {
    id: "dejarennul",
    country: "BE",
    name: "De Jaren Nul",
    mark: "00",
    logo: "/assets/radio/logos/dejarennul.svg",
    stream: "https://icecast.vrtcdn.be/stubru_dejarennul-high.mp3",
    accent: "#aa72f0",
    rgb: "170,114,240",
    noise: ["de jaren nul","studio brussel de jaren nul"],
    metadata: [{ type: "be", station: "dejarennul" }]
  },


  {
    id: "bruut",
    country: "BE",
    name: "Bruut",
    mark: "B",
    logo: "/assets/radio/logos/bruut.svg",
    stream: "https://icecast.vrtcdn.be/stubru_bruut-high.mp3",
    accent: "#dd413d",
    rgb: "221,65,61",
    noise: ["bruut","studio brussel bruut"],
    metadata: [{ type: "be", station: "bruut" }]
  },


  {
    id: "untz",
    country: "BE",
    name: "UNTZ",
    mark: "U",
    logo: "/assets/radio/logos/untz.svg",
    stream: "https://icecast.vrtcdn.be/stubru_untz-high.mp3",
    accent: "#914ce6",
    rgb: "145,76,230",
    noise: ["untz","studio brussel untz"],
    metadata: [{ type: "be", station: "untz" }]
  },


  {
    id: "vuurland",
    country: "BE",
    name: "Vuurland",
    mark: "V",
    logo: "/assets/radio/logos/vuurland.svg",
    stream: "https://icecast.vrtcdn.be/stubru_tgs-high.mp3",
    accent: "#e9897f",
    rgb: "233,137,127",
    noise: ["vuurland","studio brussel vuurland"],
    metadata: [{ type: "be", station: "vuurland" }]
  },


  {
    id: "radio2relax",
    country: "BE",
    name: "Radio 2 Relax",
    mark: "R",
    logo: "/assets/radio/logos/radio2relax.svg",
    stream: "https://icecast.vrtcdn.be/radio2_relax-high.mp3",
    accent: "#ee777e",
    rgb: "238,119,126",
    noise: ["radio 2 relax","radio2 unwind"],
    metadata: [{ type: "be", station: "radio2relax" }]
  },


  {
    id: "ketnethits",
    country: "BE",
    name: "Ketnet Hits",
    mark: "K",
    logo: "/assets/radio/logos/ketnethits.svg",
    stream: "https://icecast.vrtcdn.be/ketnetradio-high.mp3",
    accent: "#247be8",
    rgb: "36,123,232",
    noise: ["ketnet hits"],
    metadata: [{ type: "be", station: "ketnethits" }]
  },


  {
    id: "joebe",
    country: "BE",

    name: "JOE België",
    mark: "JOE",

    logo:
      "/assets/radio/logos/joenl.png",

    stream:
      "https://streams.radio.dpgmedia.cloud/redirect/joe_fm/mp3",

    accent: "#265ed7",
    rgb: "38,94,215",

    noise: [
      "joe",
      "joe nieuws"
    ],

    metadata: [
      {
        type: "be",
        station: "joebe"
      }
    ]
  },

  {
    id: "npoklassiek",
    country: "NL",
    name: "NPO Klassiek",
    mark: "KL",
    logo: "/assets/radio/logos/npoklassiek.png",
    stream: "https://icecast.omroep.nl/radio4-bb-mp3",
    accent: "#e2a624",
    rgb: "226,166,36",
    metadata: [
      {
        "type": "npo-mini",
        "channel": "npo-radio-4"
      }
    ],
    program: {"type":"npo-mini","channel":"npo-radio-4"}
  },

  {
    id: "npoblend",
    country: "NL",
    name: "NPO BLEND",
    mark: "BL",
    logo: "/assets/radio/logos/npoblend.png",
    stream: "https://icecast.omroep.nl/npoblend-bb-mp3",
    accent: "#fe7326",
    rgb: "254,115,38",
    metadata: [{type:"npo-mini",channel:"npo-blend"}],
    program: {type:"npo-mini",channel:"npo-blend"}
  },

  {
    id: "sterrennl",
    country: "NL",
    name: "NPO Sterren NL",
    mark: "SN",
    logo: "/assets/radio/logos/sterrennl.png",
    stream: "https://icecast.omroep.nl/radio2-sterrennl-mp3",
    accent: "#f6aa2a",
    rgb: "246,170,42",
    metadata: [{type:"npo-mini",channel:"npo-sterren-nl"}],
    program: {type:"npo-mini",channel:"npo-sterren-nl"}
  },

  {
    id: "noordzee",
    country: "NL",
    name: "Radio Noordzee",
    mark: "NZ",
    logo: "/assets/radio/logos/noordzee.png",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/TLPSTR17.mp3",
    accent: "#0777c9",
    rgb: "7,119,201",
    metadata: [
      {
        "type": "triton-track",
        "mount": "TLPSTR17"
      }
    ]
  },

  {
    id: "sublime",
    country: "NL",
    name: "Sublime",
    mark: "SU",
    logo: "/assets/radio/logos/sublime.png",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/SUBLIME.mp3",
    accent: "#b13d84",
    rgb: "177,61,132",
    metadata: [
      {
        "type": "triton-track",
        "mount": "SUBLIME"
      }
    ]
  },

  {
    id: "gpradio",
    country: "NL",
    name: "GPR Sportradio",
    mark: "GPR",
    logo: "/assets/radio/logos/gprsportradio.svg",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/GRAND_PRIX_RADIO.mp3",
    accent: "#00639c",
    rgb: "0,99,156",
    metadata: [
      {
        type: "triton-track",
        mount: "GRAND_PRIX_RADIO"
      }
    ],
    seoTitle: "GPR Sportradio live luisteren | {brand}",
    seoDescription: "Luister live naar GPR Sportradio, voorheen Grand Prix Radio. Volg sportnieuws, Formule 1, analyses, verslaggeving en muziek.",
    seoText: "GPR Sportradio is sinds 29 augustus 2026 de nieuwe naam van Grand Prix Radio. De Nederlandse zender combineert sportnieuws, interviews, analyses, muziek en verslaggeving over onder meer voetbal, wielrennen en autosport. Formule 1 blijft een belangrijk onderdeel van de programmering. De aanbieder bepaalt welke wedstrijden en uitzendingen live beschikbaar zijn."
  },

  {
    id: "kink80s",
    country: "NL",
    name: "KINK 80's",
    mark: "K80",
    logo: "/assets/radio/logos/themes/kink80s.png",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/KINK_DNA.mp3",
    accent: "#ececec",
    rgb: "220,220,220",
    metadata: [
      {
        "type": "triton-track",
        "mount": "KINK_DNA"
      }
    ]
  },

  {
    id: "kink90s",
    country: "NL",
    name: "KINK 90's",
    mark: "K90",
    logo: "/assets/radio/logos/themes/kink90s.png",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/KINK_90S.mp3",
    accent: "#ececec",
    rgb: "220,220,220",
    metadata: [
      {
        "type": "triton-track",
        "mount": "KINK_90S"
      }
    ]
  },

  {
    id: "kinkdistortion",
    country: "NL",
    name: "KINK Distortion",
    mark: "KD",
    logo: "/assets/radio/logos/themes/kinkdistortion.png",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/KINK_DISTORTION.mp3",
    accent: "#e44946",
    rgb: "228,73,70",
    metadata: [
      {
        "type": "triton-track",
        "mount": "KINK_DISTORTION"
      }
    ]
  },

  {
    id: "radio1080s",
    country: "NL",
    name: "Radio 10 80's Hits",
    mark: "80",
    logo: "/assets/radio/logos/themes/radio1080s.png",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/TLPSTR20.mp3",
    accent: "#e63252",
    rgb: "230,50,82",
    metadata: [
      {
        "type": "triton-track",
        "mount": "TLPSTR20"
      }
    ]
  },

  {
    id: "radio1090s",
    country: "NL",
    name: "Radio 10 90's Hits",
    mark: "90",
    logo: "/assets/radio/logos/themes/radio1090s.png",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/TLPSTR22.mp3",
    accent: "#d73255",
    rgb: "215,50,85",
    metadata: [
      {
        "type": "triton-track",
        "mount": "TLPSTR22"
      }
    ]
  },

  {
    id: "radio10nonstop",
    country: "NL",
    name: "Radio 10 Non-Stop",
    mark: "10",
    logo: "/assets/radio/logos/themes/radio10nonstop.png",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/TLPSTR15.mp3",
    accent: "#df3451",
    rgb: "223,52,81",
    metadata: [
      {
        "type": "triton-track",
        "mount": "TLPSTR15"
      }
    ]
  },

  {
    id: "skyhits",
    country: "NL",
    name: "Sky Radio Hits",
    mark: "H",
    logo: "/assets/radio/logos/themes/skyhits.png",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/SRGSTR01.mp3",
    accent: "#e53535",
    rgb: "229,53,53",
    metadata: [
      {
        "type": "triton-track",
        "mount": "SRGSTR01"
      }
    ]
  },

  {
    id: "skylovesongs",
    country: "NL",
    name: "Sky Radio Love Songs",
    mark: "♥",
    logo: "/assets/radio/logos/themes/skylovesongs.png",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/SRGSTR03.mp3",
    accent: "#c34076",
    rgb: "195,64,118",
    metadata: [
      {
        "type": "triton-track",
        "mount": "SRGSTR03"
      }
    ]
  },

  {
    id: "qnonstop",
    country: "NL",
    name: "Qmusic Non-Stop",
    mark: "QN",
    logo: "/assets/radio/logos/themes/qnonstop.png",
    stream: "https://stream.qmusic.nl/nonstop/mp3",
    accent: "#e91e4f",
    rgb: "233,30,79"
  },

  {
    id: "qeasynl",
    country: "NL",
    name: "Qmusic Easy",
    mark: "QE",
    logo: "/assets/radio/logos/themes/qeasynl.png",
    stream: "https://streams.radio.dpgmedia.cloud/redirect/qnl_easy/mp3",
    accent: "#e84e80",
    rgb: "232,78,128"
  },

  {
    id: "qenergynl",
    country: "NL",
    name: "Qmusic Energy",
    mark: "Q+",
    logo: "/assets/radio/logos/themes/qenergynl.png",
    stream: "https://streams.radio.dpgmedia.cloud/redirect/qnl_energy/mp3",
    accent: "#e11d58",
    rgb: "225,29,88"
  },

  {
    id: "radionl",
    country: "NL",
    name: "RADIONL",
    mark: "RN",
    logo: "/assets/radio/logos/radionl.png",
    stream: "https://stream.radionl.fm/radionl",
    accent: "#ef4b24",
    rgb: "239,75,36"
  },


  // Aanvullende NL-zenders (19 oktober 2026). Bestaande metadata- en artworkfuncties blijven ongewijzigd.
  {
    id: "radiodecibel",
    country: "NL",
    name: "Radio Decibel",
    mark: "DB",
    logo: "/assets/radio/logos/themes/radiodecibel.png",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/RADIODECIBEL.mp3",
    accent: "#fc382b",
    rgb: "252,56,43",
    metadata: [{ type: "triton-track", mount: "RADIODECIBEL" }]
  },

  {
    id: "538dance",
    country: "NL",
    name: "538 Dance Department",
    mark: "DNC",
    logo: "/assets/radio/logos/themes/538dance.png",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/TLPSTR01.mp3",
    accent: "#72c83e",
    rgb: "114,200,62",
    metadata: [{ type: "triton-track", mount: "TLPSTR01" }]
  },

  {
    id: "slammix",
    country: "NL",
    name: "SLAM! MixMarathon",
    mark: "MIX",
    logo: "/assets/radio/logos/themes/slammix.png",
    stream: "https://stream.slam.nl/web13_mp3",
    accent: "#e50b8c",
    rgb: "229,11,140",
    metadata: [{ type: "triton-track", mount: "WEB13_MP3" }]
  },

  {
    id: "eftelingkids",
    country: "NL",
    name: "Efteling Kids Radio",
    mark: "EK",
    logo: "/assets/radio/logos/themes/eftelingkids.png",
    stream: "https://ice.cr2.streamzilla.xlcdn.com:8000/sz=efteling=hdstream",
    accent: "#ad2355",
    rgb: "173,35,85"
  },

  {
    id: "classicnl",
    country: "NL",
    name: "classicnl",
    mark: "CL",
    logo: "/assets/radio/logos/themes/classicnl.png",
    stream: "https://stream.classic.nl/classicnl.mp3",
    accent: "#6555b2",
    rgb: "101,85,178"
  },

  {
    id: "538nonstop",
    country: "NL",
    name: "538 Non-Stop",
    mark: "NS",
    logo: "/assets/radio/logos/themes/538nonstop.png",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/TLPSTR09.mp3",
    accent: "#76bf42",
    rgb: "118,191,66",
    metadata: [{ type: "triton-track", mount: "TLPSTR09" }]
  },

  {
    id: "538greatest",
    country: "NL",
    name: "538 Greatest Hits",
    mark: "GH",
    logo: "/assets/radio/logos/themes/538greatest.png",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/TLPSTR08.mp3",
    accent: "#70c445",
    rgb: "112,196,69",
    metadata: [{ type: "triton-track", mount: "TLPSTR08" }]
  },

  {
    id: "53890s",
    country: "NL",
    name: "538 90's",
    mark: "90",
    logo: "/assets/radio/logos/themes/53890s.png",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/TLPSTR21.mp3",
    accent: "#65b637",
    rgb: "101,182,55",
    metadata: [{ type: "triton-track", mount: "TLPSTR21" }]
  },

  {
    id: "538ibiza",
    country: "NL",
    name: "538 Ibiza",
    mark: "IB",
    logo: "/assets/radio/logos/themes/538ibiza.png",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/TLPSTR19.mp3",
    accent: "#55ba90",
    rgb: "85,186,144",
    metadata: [{ type: "triton-track", mount: "TLPSTR19" }]
  },

  {
    id: "538party",
    country: "NL",
    name: "538 Party",
    mark: "PTY",
    logo: "/assets/radio/logos/themes/538party.png",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/TLPSTR16.mp3",
    accent: "#76c547",
    rgb: "118,197,71",
    metadata: [{ type: "triton-track", mount: "TLPSTR16" }]
  },

  {
    id: "538hitzone",
    country: "NL",
    name: "538 Hitzone",
    mark: "HZ",
    logo: "/assets/radio/logos/themes/538hitzone.png",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/TLPSTR11.mp3",
    accent: "#74ca3c",
    rgb: "116,202,60",
    metadata: [{ type: "triton-track", mount: "TLPSTR11" }]
  },

  {
    id: "538top50",
    country: "NL",
    name: "538 Top 50",
    mark: "50",
    logo: "/assets/radio/logos/themes/538top50.png",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/TLPSTR13.mp3",
    accent: "#7cb940",
    rgb: "124,185,64",
    metadata: [{ type: "triton-track", mount: "TLPSTR13" }]
  },

  {
    id: "qfouteuur",
    country: "NL",
    name: "Qmusic Het Foute Uur",
    mark: "FU",
    logo: "/assets/radio/logos/themes/qfouteuur.png",
    stream: "https://stream.qmusic.nl/fouteuur/mp3",
    accent: "#ed2855",
    rgb: "237,40,85"
  },

  {
    id: "qtop40",
    country: "NL",
    name: "Qmusic Top 40",
    mark: "40",
    logo: "/assets/radio/logos/themes/qtop40.png",
    stream: "https://stream.qmusic.nl/top40/mp3",
    accent: "#e61e49",
    rgb: "230,30,73"
  },

  {
    id: "q90s00s",
    country: "NL",
    name: "Qmusic 90s & 00s",
    mark: "00",
    logo: "/assets/radio/logos/themes/q90s00s.png",
    stream: "https://stream.qmusic.nl/90s-00s/mp3",
    accent: "#dd2760",
    rgb: "221,39,96"
  },

  {
    id: "q10s",
    country: "NL",
    name: "Qmusic 10s",
    mark: "10",
    logo: "/assets/radio/logos/themes/q10s.png",
    stream: "https://stream.qmusic.nl/10s/aac",
    accent: "#e82d57",
    rgb: "232,45,87"
  },

  {
    id: "qsummer",
    country: "NL",
    name: "Qmusic Summer",
    mark: "SU",
    logo: "/assets/radio/logos/themes/qsummer.png",
    stream: "https://stream.qmusic.nl/thema/mp3",
    accent: "#e2494d",
    rgb: "226,73,77"
  },

  {
    id: "radio10disco",
    country: "NL",
    name: "Radio 10 Disco Classics",
    mark: "DC",
    logo: "/assets/radio/logos/themes/radio10disco.png",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/TLPSTR23.mp3",
    accent: "#26b16b",
    rgb: "38,177,107",
    metadata: [{ type: "triton-track", mount: "TLPSTR23" }]
  },

  {
    id: "radio10soul",
    country: "NL",
    name: "Radio 10 Soul & Jazz",
    mark: "SJ",
    logo: "/assets/radio/logos/themes/radio10soul.png",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/TLPSTR04.mp3",
    accent: "#2ca17a",
    rgb: "44,161,122",
    metadata: [{ type: "triton-track", mount: "TLPSTR04" }]
  },

  {
    id: "slamnonstop",
    country: "NL",
    name: "SLAM! Non Stop",
    mark: "NS",
    logo: "/assets/radio/logos/themes/slamnonstop.png",
    stream: "https://stream.slam.nl/web10_mp3",
    accent: "#ea0988",
    rgb: "234,9,136",
    metadata: [{ type: "triton-track", mount: "WEB10_MP3" }]
  },

  {
    id: "slam00s",
    country: "NL",
    name: "SLAM! 00's",
    mark: "00",
    logo: "/assets/radio/logos/themes/slam00s.png",
    stream: "https://stream.slam.nl/web15_mp3",
    accent: "#d40a94",
    rgb: "212,10,148",
    metadata: [{ type: "triton-track", mount: "WEB15_MP3" }]
  },

  {
    id: "slam10s",
    country: "NL",
    name: "SLAM! 10's",
    mark: "10",
    logo: "/assets/radio/logos/themes/slam10s.png",
    stream: "https://stream.slam.nl/web14_mp3",
    accent: "#d40a94",
    rgb: "212,10,148",
    metadata: [{ type: "triton-track", mount: "WEB14_MP3" }]
  },

  {
    id: "slamboom",
    country: "NL",
    name: "SLAM! The Boom Room",
    mark: "BR",
    logo: "/assets/radio/logos/themes/slamboom.png",
    stream: "https://stream.slam.nl/web12_mp3",
    accent: "#e31688",
    rgb: "227,22,136",
    metadata: [{ type: "triton-track", mount: "WEB12_MP3" }]
  },

  {
    id: "slamjuize",
    country: "NL",
    name: "SLAM! Juize",
    mark: "JZ",
    logo: "/assets/radio/logos/themes/slamjuize.png",
    stream: "https://stream.slam.nl/web09_mp3",
    accent: "#df0b92",
    rgb: "223,11,146",
    metadata: [{ type: "triton-track", mount: "WEB09_MP3" }]
  },

  {
    id: "100feest",
    country: "NL",
    name: "100% NL Feest",
    mark: "FS",
    logo: "/assets/radio/logos/themes/100feest.png",
    stream: "https://stream.100p.nl/web01_mp3",
    accent: "#ef6c19",
    rgb: "239,108,25",
    metadata: [{ type: "triton-track", mount: "WEB01_MP3" }]
  },

  {
    id: "100nonstop",
    country: "NL",
    name: "100% NL Non-Stop",
    mark: "NS",
    logo: "/assets/radio/logos/themes/100nonstop.png",
    stream: "https://stream.100p.nl/web02_mp3",
    accent: "#ec6b21",
    rgb: "236,107,33",
    metadata: [{ type: "triton-track", mount: "WEB02_MP3" }]
  },

  {
    id: "1007080",
    country: "NL",
    name: "100% NL 70s & 80s",
    mark: "80",
    logo: "/assets/radio/logos/themes/1007080.png",
    stream: "https://stream.100p.nl/web03_mp3",
    accent: "#f06d28",
    rgb: "240,109,40",
    metadata: [{ type: "triton-track", mount: "WEB03_MP3" }]
  },

  {
    id: "1009000",
    country: "NL",
    name: "100% NL 90s & 00s",
    mark: "00",
    logo: "/assets/radio/logos/themes/1009000.png",
    stream: "https://stream.100p.nl/web04_mp3",
    accent: "#f3741d",
    rgb: "243,116,29",
    metadata: [{ type: "triton-track", mount: "WEB04_MP3" }]
  },

  {
    id: "veronicanonstop",
    country: "NL",
    name: "Radio Veronica Non-Stop",
    mark: "NS",
    logo: "/assets/radio/logos/themes/veronicanonstop.png",
    stream: "https://stream.radioveronica.nl/dab02",
    accent: "#168cce",
    rgb: "22,140,206",
    metadata: [{ type: "be", station: "veronicanonstop" }]
  },

  {
    id: "pinguinpop",
    country: "NL",
    name: "Pinguin Pop",
    mark: "POP",
    logo: "/assets/radio/logos/themes/pinguinpop.png",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/SP_R2591862_SC.mp3",
    accent: "#2697ae",
    rgb: "38,151,174",
    metadata: [{ type: "triton-track", mount: "SP_R2591862_SC" }]
  },

  {
    id: "pinguinclassics",
    country: "NL",
    name: "Pinguin Classics",
    mark: "CL",
    logo: "/assets/radio/logos/themes/pinguinclassics.png",
    stream: "https://streams.pinguinradio.com/PinguinClassics192.mp3",
    accent: "#237e9b",
    rgb: "35,126,155"
  },

  {
    id: "pinguingroove",
    country: "NL",
    name: "Pinguin Groove",
    mark: "GR",
    logo: "/assets/radio/logos/themes/pinguingroove.png",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/SP_R2591867_SC.mp3",
    accent: "#20a2a2",
    rgb: "32,162,162",
    metadata: [{ type: "triton-track", mount: "SP_R2591867_SC" }]
  },

  {
    id: "pinguinblues",
    country: "NL",
    name: "Pinguin Blues",
    mark: "BL",
    logo: "/assets/radio/logos/themes/pinguinblues.png",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/SP_R2406394_SC.mp3",
    accent: "#316fa4",
    rgb: "49,111,164",
    metadata: [{ type: "triton-track", mount: "SP_R2406394_SC" }]
  },

  {
    id: "l1radio",
    country: "LOCAL_NL",
    name: "L1 Radio",
    province: "Limburg",
    mark: "L1",
    logo: "/assets/radio/logos/l1radio.png",
    stream: "https://d34pj260kw1xmk.cloudfront.net/icecast/l1/radio-bb-mp3",
    accent: "#f28a21",
    rgb: "242,138,33"
  },

  {
    id: "omroepbrabant",
    country: "LOCAL_NL",
    name: "Omroep Brabant",
    province: "Noord-Brabant",
    mark: "OB",
    logo: "/assets/radio/logos/omroepbrabant.png",
    stream: "https://av.omroepbrabant.nl/icecast/omroepbrabant/mp3hq",
    accent: "#f04b2b",
    rgb: "240,75,43"
  },

  {
    id: "rtvnoord",
    country: "LOCAL_NL",
    name: "RTV Noord",
    province: "Groningen",
    mark: "NO",
    logo: "/assets/radio/logos/rtvnoord.png",
    stream: "https://media.rtvnoord.nl/icecast/rtvnoord/radio",
    accent: "#d5233b",
    rgb: "213,35,59"
  },

  {
    id: "omropfryslan",
    country: "LOCAL_NL",
    name: "Omrop Fryslân",
    province: "Friesland",
    mark: "FR",
    logo: "/assets/radio/logos/omropfryslan.png",
    stream: "https://d3pvma9xb2775h.cloudfront.net/icecast/omropfryslan/radio.mp3",
    accent: "#1365ac",
    rgb: "19,101,172"
  },

  {
    id: "rtvdrenthe",
    country: "LOCAL_NL",
    name: "RTV Drenthe",
    province: "Drenthe",
    mark: "DR",
    logo: "/assets/radio/logos/rtvdrenthe.png",
    stream: "https://cdn.rtvdrenthe.nl/icecast/rtvdrenthe/rtvradio",
    accent: "#df263a",
    rgb: "223,38,58"
  },

  {
    id: "rtvoost",
    country: "LOCAL_NL",
    name: "Radio Oost",
    province: "Overijssel",
    mark: "OO",
    logo: "/assets/radio/logos/rtvoost.png",
    stream: "https://streams.rtvoost.nl/audio/oost/mp3",
    accent: "#ef8717",
    rgb: "239,135,23"
  },

  {
    id: "omroepflevoland",
    country: "LOCAL_NL",
    name: "Omroep Flevoland",
    province: "Flevoland",
    mark: "FL",
    logo: "/assets/radio/logos/omroepflevoland.png",
    stream: "https://stream.omroepflevoland.nl/icecast/omroepflevoland/stream2",
    accent: "#009cb3",
    rgb: "0,156,179"
  },

  {
    id: "omroepgelderland",
    country: "LOCAL_NL",
    name: "Radio Gelderland",
    province: "Gelderland",
    mark: "GE",
    logo: "/assets/radio/logos/omroepgelderland.png",
    stream: "https://d2od87akyl46nm.cloudfront.net/icecast/omroepgelderland/radiogelderland",
    accent: "#e32132",
    rgb: "227,33,50"
  },

  {
    id: "radiomutrecht",
    country: "LOCAL_NL",
    name: "Radio M Utrecht",
    province: "Utrecht",
    mark: "MU",
    logo: "/assets/radio/logos/radiomutrecht.png",
    stream: "https://d18rwjdhpr8dcw.cloudfront.net/icecast/rtvutrecht/radiomutrecht-bb-mp3",
    accent: "#ed2950",
    rgb: "237,41,80"
  },

  {
    id: "nhradio",
    country: "LOCAL_NL",
    name: "NH Radio",
    province: "Noord-Holland",
    mark: "NH",
    logo: "/assets/radio/logos/nhradio.png",
    stream: "https://ice.cr6.streamzilla.xlcdn.com:8000/sz=nhnieuws=NHRadio_mp3",
    accent: "#ee7a18",
    rgb: "238,122,24"
  },

  {
    id: "omroepwest",
    country: "LOCAL_NL",
    name: "Radio West",
    province: "Zuid-Holland",
    mark: "WE",
    logo: "/assets/radio/logos/omroepwest.png",
    stream: "https://d3jhv0ayn0z3fg.cloudfront.net/icecast/omroepwest/radio",
    accent: "#1359ba",
    rgb: "19,89,186"
  },

  {
    id: "rtvrijnmond",
    country: "LOCAL_NL",
    name: "Radio Rijnmond",
    province: "Zuid-Holland",
    mark: "RI",
    logo: "/assets/radio/logos/rtvrijnmond.png",
    stream: "https://d2e9xgjjdd9cr5.cloudfront.net/icecast/rijnmond/radio-mp3",
    accent: "#e52b28",
    rgb: "229,43,40"
  },

  {
    id: "omroepzeeland",
    country: "LOCAL_NL",
    name: "Omroep Zeeland",
    province: "Zeeland",
    mark: "ZE",
    logo: "/assets/radio/logos/omroepzeeland.png",
    stream: "https://d3isaxd2t6q8zm.cloudfront.net/icecast/omroepzeeland/omroepzeeland_radio",
    accent: "#117bbc",
    rgb: "17,123,188"
  },

  {
    id: "skychristmas",
    country: "NL",
    name: "Sky Radio Christmas",
    mark: "SKY",
    logo: "/assets/radio/logos/skyradio.png",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/SRGSTR08.mp3",
    accent: "#ef3123",
    rgb: "239,49,35",
    christmas: true,
    metadata: [
      {
        type: "triton-track",
        mount: "SRGSTR08"
      },
      {
        type: "be",
        station: "skychristmas"
      }
    ]
  },

  {
    id: "qchristmas",
    country: "NL",
    name: "Qmusic Christmas",
    mark: "Q",
    logo: "/assets/radio/logos/qmusic.png",
    stream: "https://stream.qmusic.nl/thema/mp3",
    accent: "#e71d4f",
    rgb: "231,29,79",
    christmas: true,
    metadata: [
      {
        type: "be",
        station: "qchristmas"
      }
    ]
  },

  {
    id: "joechristmas",
    country: "BE",
    name: "JOE Christmas",
    mark: "JOE",
    logo: "/assets/radio/logos/joenl.png",
    stream: "https://audio-streaming.joe.be/joe-christmas.aac",
    accent: "#265ed7",
    rgb: "38,94,215",
    christmas: true,
    metadata: [
      {
        type: "be",
        station: "joechristmas"
      }
    ]
  },

  {
    id: "nostalgiechristmas",
    country: "BE",
    name: "Nostalgie Christmas",
    mark: "NC",
    logo: "/assets/radio/logos/nostalgiechristmas.svg",
    stream: "https://stream.rcs.revma.com/hdv48cq4ehuvv",
    accent: "#b52c39",
    rgb: "181,44,57",
    christmas: true,
    metadata: [
      {
        type: "be",
        station: "nostalgiechristmas"
      }
    ]
  },

  {
    id: "noordzeekerstbe",
    country: "BE",
    name: "Kerstradio Noordzee",
    mark: "NZ",
    logo: "/assets/radio/logos/noordzeekerstbe.svg",
    stream: "https://stream.noordzee105.be/krn",
    accent: "#087d83",
    rgb: "8,125,131",
    christmas: true,
    metadata: [
      {
        type: "be",
        station: "noordzeekerstbe"
      }
    ]
  },

  {
    id: "beonexmas",
    country: "BE",
    name: "Be One Xmas",
    mark: "B1",
    logo: "/assets/radio/logos/beonexmas.svg",
    stream: "https://live.radiostudio.be/beonexmas",
    accent: "#b52c39",
    rgb: "181,44,57",
    christmas: true,
    metadata: [
      {
        type: "be",
        station: "beonexmas"
      }
    ]
  },

  {
    id: "tukkerfm",
    name: "Tukker FM",
    country: "NL",
    mark: "TUKKER",
    logo: "/assets/radio/logos/tukkerfm.png",
    stream: "https://stream.tukkerfm.nl/tukkerfm",
    accent: "#d91e25",
    rgb: "217,30,37",
    metadata: [
      {
        type: "be",
        station: "tukkerfm"
      }
    ],
    genres: [
      "nederlandstalige-radio"
    ],
    seoTitle: "Tukker FM live luisteren | {brand}",
    seoDescription: "Luister naar Tukker FM. Piratenmuziek, Nederlandstalige nummers en muziek uit de streek.",
    seoText: "Piratenmuziek, Nederlandstalige nummers en muziek uit de streek.",
    hidden: false
  },

  {
    id: "qmusiclimburg",
    name: "Qmusic Limburg",
    country: "LOCAL_NL",
    province: "Limburg",
    mark: "Q LIM",
    logo: "/assets/radio/logos/qmusiclimburg.png",
    stream: "https://audio-streaming.qmusic.nl/Qmusic_qlmb.mp3",
    accent: "#e71d4f",
    rgb: "231,29,79",
    metadata: [
      {
        type: "be",
        station: "qmusiclimburg"
      }
    ],
    genres: [],
    seoTitle: "Qmusic Limburg live luisteren | {brand}",
    seoDescription: "Luister naar Qmusic Limburg. De Limburgse editie van Qmusic, met muziek en regionale aandacht.",
    seoText: "De Limburgse editie van Qmusic, met muziek en regionale aandacht.",
    hidden: false
  },

  {
    id: "veronica80s",
    name: "Radio Veronica De Beste 80's",
    country: "NL",
    mark: "80s",
    logo: "/assets/radio/logos/veronica80s.png",
    stream: "https://stream.radioveronica.nl/dab01",
    accent: "#169bd7",
    rgb: "22,155,215",
    metadata: [
      {
        type: "be",
        station: "veronica80s"
      }
    ],
    genres: [
      "jaren-80-radio"
    ],
    seoTitle: "Radio Veronica De Beste 80's live luisteren | {brand}",
    seoDescription: "Luister naar Radio Veronica De Beste 80's. Muziek uit de jaren tachtig, van pop tot rock.",
    seoText: "Muziek uit de jaren tachtig, van pop tot rock.",
    hidden: false
  },

  {
    id: "radio106070",
    name: "Radio 10 60's & 70's Hits",
    country: "NL",
    mark: "60/70",
    logo: "/assets/radio/logos/radio106070.png",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/TLPSTR18.mp3",
    accent: "#2eb168",
    rgb: "46,177,104",
    metadata: [
      {
        type: "triton-track",
        mount: "TLPSTR18"
      },
      {
        type: "be",
        station: "radio106070"
      }
    ],
    genres: [],
    seoTitle: "Radio 10 60's & 70's Hits live luisteren | {brand}",
    seoDescription: "Luister naar Radio 10 60's & 70's Hits. Hits uit de jaren zestig en zeventig.",
    seoText: "Hits uit de jaren zestig en zeventig.",
    hidden: false
  },

  {
    id: "radio10top4000",
    name: "Radio 10 Top 4000",
    country: "NL",
    mark: "4000",
    logo: "/assets/radio/logos/radio10top4000.png",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/TLPSTR24.mp3",
    accent: "#2eb168",
    rgb: "46,177,104",
    metadata: [
      {
        type: "triton-track",
        mount: "TLPSTR24"
      },
      {
        type: "be",
        station: "radio10top4000"
      }
    ],
    genres: [],
    seoTitle: "Radio 10 Top 4000 live luisteren | {brand}",
    seoDescription: "Luister naar Radio 10 Top 4000. Muziek uit de Top 4000 van Radio 10.",
    seoText: "Muziek uit de Top 4000 van Radio 10.",
    hidden: false
  },

  {
    id: "joenonstop",
    name: "JOE Non-Stop",
    country: "NL",
    mark: "JOE",
    logo: "/assets/radio/logos/joenonstop.png",
    stream: "https://audio-streaming.joe.nl/Joe_nl_nonstop_high.aac",
    accent: "#2968d5",
    rgb: "41,104,213",
    metadata: [
      {
        type: "be",
        station: "joenonstop"
      }
    ],
    genres: [
      "non-stop-radio"
    ],
    seoTitle: "JOE Non-Stop live luisteren | {brand}",
    seoDescription: "Luister naar JOE Non-Stop. Een doorlopend muziekkanaal van JOE.",
    seoText: "Een doorlopend muziekkanaal van JOE.",
    hidden: false
  },

  {
    id: "sky0010",
    name: "Sky Radio 00's & 10's",
    country: "NL",
    mark: "00/10",
    logo: "/assets/radio/logos/sky0010.png",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/SRGSTR05.mp3",
    accent: "#ef3123",
    rgb: "239,49,35",
    metadata: [
      {
        type: "triton-track",
        mount: "SRGSTR05"
      },
      {
        type: "be",
        station: "sky0010"
      }
    ],
    genres: [
      "jaren-2000-radio"
    ],
    seoTitle: "Sky Radio 00's & 10's live luisteren | {brand}",
    seoDescription: "Luister naar Sky Radio 00's & 10's. Popmuziek uit de jaren nul en tien.",
    seoText: "Popmuziek uit de jaren nul en tien.",
    hidden: false
  },

  {
    id: "sky80s",
    name: "Sky Radio 80's Hits",
    country: "NL",
    mark: "80s",
    logo: "/assets/radio/logos/sky80s.png",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/SRGSTR04.mp3",
    accent: "#ef3123",
    rgb: "239,49,35",
    metadata: [
      {
        type: "triton-track",
        mount: "SRGSTR04"
      },
      {
        type: "be",
        station: "sky80s"
      }
    ],
    genres: [
      "jaren-80-radio"
    ],
    seoTitle: "Sky Radio 80's Hits live luisteren | {brand}",
    seoDescription: "Luister naar Sky Radio 80's Hits. Popklassiekers uit de jaren tachtig.",
    seoText: "Popklassiekers uit de jaren tachtig.",
    hidden: false
  },

  {
    id: "skyhitswork",
    name: "Sky Radio Hits@Work",
    country: "NL",
    mark: "WORK",
    logo: "/assets/radio/logos/skyhitswork.png",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/SRGSTR24.mp3",
    accent: "#ef3123",
    rgb: "239,49,35",
    metadata: [
      {
        type: "triton-track",
        mount: "SRGSTR24"
      },
      {
        type: "be",
        station: "skyhitswork"
      }
    ],
    genres: [
      "non-stop-radio"
    ],
    seoTitle: "Sky Radio Hits@Work live luisteren | {brand}",
    seoDescription: "Luister naar Sky Radio Hits@Work. Muziek voor tijdens het werken.",
    seoText: "Muziek voor tijdens het werken.",
    hidden: false
  },

  {
    id: "skytop1000",
    name: "Sky Radio Top 1000",
    country: "NL",
    mark: "1000",
    logo: "/assets/radio/logos/skytop1000.png",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/SRGSTR07.mp3",
    accent: "#ef3123",
    rgb: "239,49,35",
    metadata: [
      {
        type: "triton-track",
        mount: "SRGSTR07"
      },
      {
        type: "be",
        station: "skytop1000"
      }
    ],
    genres: [],
    seoTitle: "Sky Radio Top 1000 live luisteren | {brand}",
    seoDescription: "Luister naar Sky Radio Top 1000. Hits uit de Top 1000 van Sky Radio.",
    seoText: "Hits uit de Top 1000 van Sky Radio.",
    hidden: false
  },

  {
    id: "skysmooth",
    name: "Sky Radio Smooth Hits",
    country: "NL",
    mark: "SMOOTH",
    logo: "/assets/radio/logos/skysmooth.png",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/SRGSTR15.mp3",
    accent: "#ef3123",
    rgb: "239,49,35",
    metadata: [
      {
        type: "triton-track",
        mount: "SRGSTR15"
      },
      {
        type: "be",
        station: "skysmooth"
      }
    ],
    genres: [
      "relax-radio"
    ],
    seoTitle: "Sky Radio Smooth Hits live luisteren | {brand}",
    seoDescription: "Luister naar Sky Radio Smooth Hits. Rustige, melodieuze hits.",
    seoText: "Rustige, melodieuze hits.",
    hidden: false
  },

  {
    id: "skysummer",
    name: "Sky Radio Summer Hits",
    country: "NL",
    mark: "SUMMER",
    logo: "/assets/radio/logos/skysummer.png",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/SRGSTR28.mp3",
    accent: "#ef3123",
    rgb: "239,49,35",
    metadata: [
      {
        type: "triton-track",
        mount: "SRGSTR28"
      },
      {
        type: "be",
        station: "skysummer"
      }
    ],
    genres: [],
    seoTitle: "Sky Radio Summer Hits live luisteren | {brand}",
    seoDescription: "Luister naar Sky Radio Summer Hits. Een themakanaal met zomerse hits.",
    seoText: "Een themakanaal met zomerse hits.",
    hidden: false
  },

  {
    id: "sublimejazz",
    name: "Sublime Jazz",
    country: "NL",
    mark: "JAZZ",
    logo: "/assets/radio/logos/sublimejazz.png",
    stream: "https://stream.sublime.nl/web21_mp3",
    accent: "#b13d84",
    rgb: "177,61,132",
    metadata: [
      {
        type: "be",
        station: "sublimejazz"
      }
    ],
    genres: [
      "jazz-soul-radio"
    ],
    seoTitle: "Sublime Jazz live luisteren | {brand}",
    seoDescription: "Luister naar Sublime Jazz. Een muziekkanaal met jazz.",
    seoText: "Een muziekkanaal met jazz.",
    hidden: false
  },

  {
    id: "sublimesoul",
    name: "Sublime Soul Classics",
    country: "NL",
    mark: "SOUL",
    logo: "/assets/radio/logos/sublimesoul.png",
    stream: "https://stream.sublime.nl/web22_mp3",
    accent: "#b13d84",
    rgb: "177,61,132",
    metadata: [
      {
        type: "be",
        station: "sublimesoul"
      }
    ],
    genres: [
      "jazz-soul-radio"
    ],
    seoTitle: "Sublime Soul Classics live luisteren | {brand}",
    seoDescription: "Luister naar Sublime Soul Classics. Soulklassiekers van Sublime.",
    seoText: "Soulklassiekers van Sublime.",
    hidden: false
  },

  {
    id: "sublimechill",
    name: "Sublime Sunday Chill",
    country: "NL",
    mark: "CHILL",
    logo: "/assets/radio/logos/sublimechill.png",
    stream: "https://stream.sublime.nl/web23_mp3",
    accent: "#b13d84",
    rgb: "177,61,132",
    metadata: [
      {
        type: "be",
        station: "sublimechill"
      }
    ],
    genres: [
      "relax-radio"
    ],
    seoTitle: "Sublime Sunday Chill live luisteren | {brand}",
    seoDescription: "Luister naar Sublime Sunday Chill. Ontspannen muziek van Sublime.",
    seoText: "Ontspannen muziek van Sublime.",
    hidden: false
  },

  {
    id: "sublimerb",
    name: "Sublime R&B 90's & 00's",
    country: "NL",
    mark: "R&B",
    logo: "/assets/radio/logos/sublimerb.png",
    stream: "https://stream.sublime.nl/web20_mp3",
    accent: "#b13d84",
    rgb: "177,61,132",
    metadata: [
      {
        type: "be",
        station: "sublimerb"
      }
    ],
    genres: [
      "jaren-90-radio",
      "jaren-2000-radio"
    ],
    seoTitle: "Sublime R&B 90's & 00's live luisteren | {brand}",
    seoDescription: "Luister naar Sublime R&B 90's & 00's. R&B uit de jaren negentig en nul.",
    seoText: "R&B uit de jaren negentig en nul.",
    hidden: false
  },

  {
    id: "radiobene",
    name: "Radio Bene",
    country: "BE",
    mark: "Radio Bene",
    logo: "/assets/radio/logos/radiobene.svg",
    stream: "https://icecast.vrtcdn.be/radiobene-high.mp3",
    accent: "#e94c27",
    rgb: "233,76,39",
    genres: [
      "nederlandstalige-radio"
    ],
    seoTitle: "Radio Bene live luisteren | {brand}",
    seoDescription: "Radio Bene live luisteren: Vlaamse en Nederlandstalige artiesten en vertrouwde evergreens bij VRT.",
    seoText: "Radio Bene is een digitaal VRT-kanaal met aandacht voor vertrouwde liedjes en muziek van Vlaamse en Nederlandstalige artiesten. Het station vult het brede Radio 2-aanbod aan."
  },

  {
    id: "klaracontinuo",
    name: "Klara Continuo",
    country: "BE",
    mark: "Klara Continuo",
    logo: "/assets/radio/logos/klaracontinuo.svg",
    stream: "https://icecast.vrtcdn.be/klaracontinuo-high.mp3",
    accent: "#51436a",
    rgb: "81,67,106",
    genres: [
      "klassieke-radio",
      "non-stop-radio"
    ],
    seoTitle: "Klara Continuo live luisteren | {brand}",
    seoDescription: "Klara Continuo live luisteren: Het digitale VRT-kanaal voor doorlopende klassieke muziek.",
    seoText: "Klara Continuo biedt klassieke muziek als doorlopend luisteraanbod naast de reguliere Klara-programmering. Het kanaal is bedoeld voor wie vooral naar de muziek zelf wil luisteren."
  },

  {
    id: "radio2antwerpen",
    name: "Radio 2 Antwerpen",
    country: "BE",
    mark: "Radio 2 Antwerpen",
    logo: "/assets/radio/logos/radio2antwerpen.svg",
    stream: "https://icecast.vrtcdn.be/ra2ant-high.mp3",
    accent: "#d32348",
    rgb: "211,35,72",
    genres: [],
    seoTitle: "Radio 2 Antwerpen live luisteren | {brand}",
    seoDescription: "Radio 2 Antwerpen live luisteren: De regionale VRT-editie voor Antwerpen.",
    seoText: "Radio 2 Antwerpen combineert de gedeelde Vlaamse Radio 2-programmering met de regionale editie voor Antwerpen. Regionale momenten onderscheiden deze stream van de andere provinciale versies."
  },

  {
    id: "radio2oostvlaanderen",
    name: "Radio 2 Oost-Vlaanderen",
    country: "BE",
    mark: "Radio 2 Oost-Vlaande",
    logo: "/assets/radio/logos/radio2oostvlaanderen.svg",
    stream: "https://icecast.vrtcdn.be/ra2ovl-high.mp3",
    accent: "#d32348",
    rgb: "211,35,72",
    genres: [],
    seoTitle: "Radio 2 Oost-Vlaanderen live luisteren | {brand}",
    seoDescription: "Radio 2 Oost-Vlaanderen live luisteren: De VRT-editie voor Oost-Vlaanderen.",
    seoText: "De Oost-Vlaamse versie van Radio 2 is bedoeld voor luisteraars die de regionale uitzendingen uit Oost-Vlaanderen willen volgen. Een groot deel van het overige programma wordt gedeeld met Radio 2 in andere provincies."
  },

  {
    id: "radio2westvlaanderen",
    name: "Radio 2 West-Vlaanderen",
    country: "BE",
    mark: "Radio 2 West-Vlaande",
    logo: "/assets/radio/logos/radio2westvlaanderen.svg",
    stream: "https://icecast.vrtcdn.be/ra2wvl-high.mp3",
    accent: "#d32348",
    rgb: "211,35,72",
    genres: [],
    seoTitle: "Radio 2 West-Vlaanderen live luisteren | {brand}",
    seoDescription: "Radio 2 West-Vlaanderen live luisteren: VRT-radio met de West-Vlaamse regionale editie.",
    seoText: "Deze Radio 2-stream volgt de regionale editie voor West-Vlaanderen. Naast de gezamenlijke Vlaamse programmering biedt de versie regionale uitzendingen voor West-Vlaanderen."
  },

  {
    id: "radio2vlaamsbrabant",
    name: "Radio 2 Vlaams-Brabant",
    country: "BE",
    mark: "Radio 2 Vlaams-Braba",
    logo: "/assets/radio/logos/radio2vlaamsbrabant.svg",
    stream: "https://icecast.vrtcdn.be/ra2vlb-high.mp3",
    accent: "#d32348",
    rgb: "211,35,72",
    genres: [],
    seoTitle: "Radio 2 Vlaams-Brabant live luisteren | {brand}",
    seoDescription: "Radio 2 Vlaams-Brabant live luisteren: De regionale VRT-stream voor Vlaams-Brabant.",
    seoText: "Radio 2 Vlaams-Brabant geeft toegang tot de regionale editie voor Vlaams-Brabant. De uitzendingen zijn onderdeel van het Radio 2-netwerk, met provinciale en gezamenlijk uitgezonden programma's."
  },

  {
    id: "qfouteradio",
    name: "Q-Foute Radio",
    country: "BE",
    mark: "Q-Foute Radio",
    logo: "/assets/radio/logos/qfouteradio.png",
    stream: "https://streams.radio.dpgmedia.cloud/redirect/foute_radio_be/mp3",
    accent: "#e92469",
    rgb: "233,36,105",
    genres: [
      "feest-radio"
    ],
    seoTitle: "Q-Foute Radio live luisteren | {brand}",
    seoDescription: "Q-Foute Radio live luisteren: Vlaamse feesthits en herkenbare meezingers van Qmusic.",
    seoText: "Q-Foute Radio is het Vlaamse themakanaal voor uitbundige hits en guilty pleasures. Het aanbod sluit aan bij de foute muziektraditie van Qmusic."
  },

  {
    id: "qallstars",
    name: "Q-Allstars",
    country: "BE",
    mark: "Q-Allstars",
    logo: "/assets/radio/logos/qallstars.svg",
    stream: "https://streams.radio.dpgmedia.cloud/redirect/qbe_allstars/mp3",
    accent: "#7148a3",
    rgb: "113,72,163",
    genres: [],
    seoTitle: "Q-Allstars live luisteren | {brand}",
    seoDescription: "Q-Allstars live luisteren: Bekende Qmusic-hits uit eerdere jaren.",
    seoText: "Q-Allstars brengt herkenbare muziek uit de geschiedenis van de hitradio bijeen. Het kanaal vormt een alternatief voor de actuele hitprogrammering op Qmusic België."
  },

  {
    id: "joegold",
    name: "JOE Gold",
    country: "BE",
    mark: "JOE Gold",
    logo: "/assets/radio/logos/joegold.png",
    stream: "https://streams.radio.dpgmedia.cloud/redirect/joe_gold/mp3",
    accent: "#b98a30",
    rgb: "185,138,48",
    genres: [],
    seoTitle: "JOE Gold live luisteren | {brand}",
    seoDescription: "JOE Gold live luisteren: Klassieke pophits en muzikale herinneringen uit Vlaanderen.",
    seoText: "JOE Gold is een themakanaal van JOE met een nadruk op oudere, herkenbare hits. Wie de muziek van eerdere generaties wil herontdekken, vindt hier een ander aanbod dan op de hoofdzender."
  },

  {
    id: "joe80s90s",
    name: "JOE 80s & 90s",
    country: "BE",
    mark: "JOE 80s & 90s",
    logo: "/assets/radio/logos/joe80s90s.png",
    stream: "https://streams.radio.dpgmedia.cloud/redirect/joe_80s_90s/mp3",
    accent: "#df6d26",
    rgb: "223,109,38",
    genres: [
      "jaren-80-radio",
      "jaren-90-radio"
    ],
    seoTitle: "JOE 80s & 90s live luisteren | {brand}",
    seoDescription: "JOE 80s & 90s live luisteren: Pop- en radiohits uit de jaren tachtig en negentig.",
    seoText: "Op JOE 80s & 90s staan twee herkenbare muziekdecennia centraal. Het Vlaamse kanaal brengt de popmuziek uit de jaren tachtig en negentig samen in één luisteromgeving."
  },

  {
    id: "joetop2000",
    name: "JOE Top 2000",
    country: "BE",
    mark: "JOE Top 2000",
    logo: "/assets/radio/logos/joetop2000.svg",
    stream: "https://streams.radio.dpgmedia.cloud/redirect/top2000/mp3",
    accent: "#f19c27",
    rgb: "241,156,39",
    genres: [],
    seoTitle: "JOE Top 2000 live luisteren | {brand}",
    seoDescription: "JOE Top 2000 live luisteren: Bekende nummers uit de Vlaamse JOE-hitlijstwereld.",
    seoText: "JOE Top 2000 sluit aan bij de bekende muzieklijst van JOE. Het themakanaal is gericht op herkenbare liedjes die bij meerdere generaties luisteraars in het geheugen zitten."
  },

  {
    id: "joeeasy",
    name: "JOE Easy",
    country: "BE",
    mark: "JOE Easy",
    logo: "/assets/radio/logos/joeeasy.svg",
    stream: "https://streams.radio.dpgmedia.cloud/redirect/joe_easy/mp3",
    accent: "#69949c",
    rgb: "105,148,156",
    genres: [
      "relax-radio"
    ],
    seoTitle: "JOE Easy live luisteren | {brand}",
    seoDescription: "JOE Easy live luisteren: Een rustiger muziekselectie binnen het Vlaamse JOE-aanbod.",
    seoText: "JOE Easy biedt een kalmere selectie voor luistermomenten waarop een uitgesproken energieke radiozender minder passend is. Het is een afzonderlijk digitaal kanaal van JOE."
  },

  {
    id: "joelagelanden",
    name: "JOE Lage Landen",
    country: "BE",
    mark: "JOE Lage Landen",
    logo: "/assets/radio/logos/joelagelanden.svg",
    stream: "https://streams.radio.dpgmedia.cloud/redirect/joe_lage_landen/mp3",
    accent: "#d16a28",
    rgb: "209,106,40",
    genres: [
      "nederlandstalige-radio"
    ],
    seoTitle: "JOE Lage Landen live luisteren | {brand}",
    seoDescription: "JOE Lage Landen live luisteren: Muziek uit Nederland en Vlaanderen bij JOE.",
    seoText: "JOE Lage Landen geeft muziek uit de Lage Landen een eigen plek in het Vlaamse radioaanbod. Het themakanaal is interessant voor luisteraars die artiesten van dichter bij huis zoeken."
  },

  {
    id: "willyclassx",
    name: "Willy Class X",
    country: "BE",
    mark: "Willy Class X",
    logo: "/assets/radio/logos/willyclassx.svg",
    stream: "https://streams.radio.dpgmedia.cloud/redirect/willy_be_class_x/mp3",
    accent: "#e03c29",
    rgb: "224,60,41",
    genres: [
      "rock-radio"
    ],
    seoTitle: "Willy Class X live luisteren | {brand}",
    seoDescription: "Willy Class X live luisteren: Rockklassiekers en gitaarmuziek uit het Vlaamse Willy-aanbod.",
    seoText: "Willy Class X is een digitaal rockkanaal van Willy. Het legt de nadruk op herkenbare muziek uit de rockgeschiedenis en vormt een aanvulling op het bredere Willy-programma."
  },

  {
    id: "playnostalgie",
    name: "Play Nostalgie",
    country: "BE",
    mark: "Play Nostalgie",
    logo: "/assets/radio/logos/playnostalgie.svg",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/NOSTALGIEWHATAFEELING.mp3",
    accent: "#db2035",
    rgb: "219,32,53",
    genres: [],
    seoTitle: "Play Nostalgie live luisteren | {brand}",
    seoDescription: "Play Nostalgie live luisteren: Herkenbare hits en muziekherinneringen uit Vlaanderen.",
    seoText: "Play Nostalgie brengt vertrouwde popmuziek en hits uit verschillende decennia samen. Het Vlaamse station richt zich op luisteraars die graag bekende nummers terughoren.",
    metadata: [
      {
        type: "triton-track",
        mount: "NOSTALGIEWHATAFEELING"
      }
    ]
  },

  {
    id: "nostalgieplus",
    name: "Nostalgie Plus",
    country: "BE",
    mark: "Nostalgie Plus",
    logo: "/assets/radio/logos/nostalgieplus.png",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/NOSTALGIEPLUS.mp3",
    accent: "#bc233b",
    rgb: "188,35,59",
    genres: [],
    seoTitle: "Nostalgie Plus live luisteren | {brand}",
    seoDescription: "Nostalgie Plus live luisteren: Oudere muziekklassiekers van het Vlaamse Nostalgie-aanbod.",
    seoText: "Nostalgie Plus is de aanvullende Vlaamse zender voor luisteraars die vooral oudere hits en evergreens waarderen. Het aanbod verschilt van de reguliere Play Nostalgie-uitzending.",
    metadata: [
      {
        type: "triton-track",
        mount: "NOSTALGIEPLUS"
      }
    ]
  },

  {
    id: "topradio",
    name: "TOPradio",
    country: "BE",
    mark: "TOPradio",
    logo: "/assets/radio/logos/topradio.png",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/TOP_RADIO.mp3",
    accent: "#e53a27",
    rgb: "229,58,39",
    genres: [
      "dance-radio"
    ],
    seoTitle: "TOPradio live luisteren | {brand}",
    seoDescription: "TOPradio live luisteren: Elektronische muziek en dancehits uit Vlaanderen.",
    seoText: "TOPradio is een Vlaamse radiozender voor liefhebbers van dance en elektronische muziek. De combinatie van clubmuziek en radioprogramma's maakt het station een alternatief voor algemene hitradio.",
    metadata: [
      {
        type: "triton-track",
        mount: "TOP_RADIO"
      }
    ]
  },

  {
    id: "oneworldradio",
    name: "Tomorrowland One World Radio",
    country: "BE",
    mark: "Tomorrowland One Wor",
    logo: "/assets/radio/logos/oneworldradio.svg",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/OWR_DAB.mp3",
    accent: "#222222",
    rgb: "34,34,34",
    genres: [
      "dance-radio"
    ],
    seoTitle: "Tomorrowland One World Radio live luisteren | {brand}",
    seoDescription: "Tomorrowland One World Radio live luisteren: Elektronische muziek uit de wereld van Tomorrowland.",
    seoText: "One World Radio verbindt de muziekwereld van Tomorrowland met een doorlopende radio-uitzending. Luister naar elektronische muziek, dj-mixen en programma's rond de internationale dancecultuur.",
    metadata: [
      {
        type: "triton-track",
        mount: "OWR_DAB"
      }
    ]
  },

  {
    id: "mentpopradio",
    name: "MENTpopradio",
    country: "BE",
    mark: "MENTpopradio",
    logo: "/assets/radio/logos/mentpopradio.png",
    stream: "https://stream.rcs.revma.com/uus43hh3axcwv",
    accent: "#cc2441",
    rgb: "204,36,65",
    genres: [],
    seoTitle: "MENTpopradio live luisteren | {brand}",
    seoDescription: "MENTpopradio live luisteren: De Vlaamse muziekzender uit het MENT-aanbod.",
    seoText: "MENTpopradio is een Vlaamse muziekzender die aansluit bij het muziekmerk MENT. Het kanaal biedt een aanvullende luisterkeuze naast de grote landelijke Vlaamse hitzenders."
  },

  {
    id: "top2",
    name: "TOP2",
    country: "BE",
    mark: "TOP2",
    logo: "/assets/radio/logos/top2.png",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/TOP_ZILLION.mp3",
    accent: "#f45327",
    rgb: "244,83,39",
    genres: [
      "dance-radio"
    ],
    seoTitle: "TOP2 live luisteren | {brand}",
    seoDescription: "TOP2 live luisteren: Een extra elektronisch muziekkanaal van TOPradio.",
    seoText: "TOP2 is een afzonderlijk digitaal kanaal binnen het aanbod van TOPradio. Het is gericht op luisteraars die elektronische muziek willen ontdekken buiten de reguliere TOPradio-uitzending.",
    metadata: [
      {
        type: "triton-track",
        mount: "TOP_ZILLION"
      }
    ]
  },

  {
    id: "yoursaferadio",
    name: "Yoursafe Radio",
    country: "NL",
    mark: "Yoursafe Radio",
    logo: "/assets/radio/logos/yoursaferadio.png",
    stream: "https://streams.radiomast.io/7f5e877e-8c01-4a7b-9435-c8bfd21f25cc",
    accent: "#ef395c",
    rgb: "239,57,92",
    genres: [],
    seoTitle: "Yoursafe Radio live luisteren | {brand}",
    seoDescription: "Yoursafe Radio live luisteren: Een Nederlandse muziekzender binnen het landelijke aanbod.",
    seoText: "Yoursafe Radio is een Nederlandse radiozender met een eigen muziekprofiel. Het station biedt een alternatief voor de bekende grote Nederlandse hitzenders."
  },

  {
    id: "grootnieuwsradio",
    name: "Groot Nieuws Radio",
    country: "NL",
    mark: "Groot Nieuws Radio",
    logo: "/assets/radio/logos/grootnieuwsradio.png",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/GNR.mp3",
    accent: "#e28426",
    rgb: "226,132,38",
    genres: [],
    seoTitle: "Groot Nieuws Radio live luisteren | {brand}",
    seoDescription: "Groot Nieuws Radio live luisteren: Christelijke muziek, gesprekken en radioprogramma's.",
    seoText: "Groot Nieuws Radio is een Nederlandse christelijke radiozender. Het programma combineert muziek met gesprekken en aandacht voor geloof en het dagelijks leven.",
    metadata: [
      {
        type: "triton-track",
        mount: "GNR"
      }
    ]
  },

  {
    id: "radiomaria",
    name: "Radio Maria",
    country: "NL",
    mark: "Radio Maria",
    logo: "/assets/radio/logos/radiomaria.svg",
    stream: "https://stream.radiomaria.nl",
    accent: "#346cb0",
    rgb: "52,108,176",
    genres: [],
    seoTitle: "Radio Maria live luisteren | {brand}",
    seoDescription: "Radio Maria live luisteren: Katholieke radio met gebed, gesprekken en geloofsprogramma's.",
    seoText: "Radio Maria Nederland richt zich op het katholieke geloof. De zender biedt onder meer gebed, bezinning en gesproken programma's en verschilt daarmee van reguliere muziekstations."
  },

  {
    id: "concertzender",
    name: "Concertzender",
    country: "NL",
    mark: "Concertzender",
    logo: "/assets/radio/logos/concertzender.svg",
    stream: "https://streams.concertzender.nl:8006/live",
    accent: "#344d77",
    rgb: "52,77,119",
    genres: [
      "klassieke-radio",
      "jazz-soul-radio"
    ],
    seoTitle: "Concertzender live luisteren | {brand}",
    seoDescription: "Concertzender live luisteren: Klassieke muziek, jazz en avontuurlijke muziekprogramma's.",
    seoText: "De Concertzender biedt samengestelde muziekprogramma's voor nieuwsgierige luisteraars. Naast klassieke muziek is er ruimte voor jazz, hedendaagse composities en andere muziek die minder vaak op algemene radio te horen is."
  },

  {
    id: "pinguinindie",
    name: "Pinguin Indie",
    country: "NL",
    mark: "Pinguin Indie",
    logo: "/assets/radio/logos/pinguinindie.svg",
    stream: "https://streams.pinguinradio.com/PinguinRadio192.mp3",
    accent: "#222222",
    rgb: "34,34,34",
    genres: [
      "rock-radio"
    ],
    seoTitle: "Pinguin Indie live luisteren | {brand}",
    seoDescription: "Pinguin Indie live luisteren: Onafhankelijke en alternatieve muziek van Pinguin Radio.",
    seoText: "Pinguin Indie is het kanaal van Pinguin Radio voor alternatieve muziek en onafhankelijke artiesten. Het biedt luisteraars een gelegenheid om muziek buiten de gebruikelijke hitlijsten te ontdekken."
  },

  {
    id: "pinguinontherocks",
    name: "Pinguin On The Rocks",
    country: "NL",
    mark: "Pinguin On The Rocks",
    logo: "/assets/radio/logos/pinguinontherocks.svg",
    stream: "https://streams.pinguinradio.com/PinguinOnTheRocks192.mp3",
    accent: "#a33b2a",
    rgb: "163,59,42",
    genres: [
      "rock-radio"
    ],
    seoTitle: "Pinguin On The Rocks live luisteren | {brand}",
    seoDescription: "Pinguin On The Rocks live luisteren: Stevige gitaarmuziek uit het Pinguin Radio-aanbod.",
    seoText: "Pinguin On The Rocks legt de nadruk op stevige rock en gitaarmuziek. Het kanaal bevindt zich tussen het brede alternatieve Pinguin-aanbod en het zwaardere Aardschok-profiel."
  },

  {
    id: "pinguinaardschok",
    name: "Pinguin Aardschok",
    country: "NL",
    mark: "Pinguin Aardschok",
    logo: "/assets/radio/logos/pinguinaardschok.svg",
    stream: "https://streams.pinguinradio.com/Aardschok192.mp3",
    accent: "#393939",
    rgb: "57,57,57",
    genres: [
      "rock-radio"
    ],
    seoTitle: "Pinguin Aardschok live luisteren | {brand}",
    seoDescription: "Pinguin Aardschok live luisteren: Metal en zware gitaarmuziek.",
    seoText: "Pinguin Aardschok is gericht op het stevigste deel van de rockwereld, waaronder metal. Het onderscheidt zich van de toegankelijkere gitaarmuziek op Pinguin On The Rocks."
  },

  {
    id: "pinguinpluche",
    name: "Pinguin Pluche",
    country: "NL",
    mark: "Pinguin Pluche",
    logo: "/assets/radio/logos/pinguinpluche.svg",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/SP_R2591410_SC.mp3",
    accent: "#97688c",
    rgb: "151,104,140",
    genres: [
      "relax-radio"
    ],
    seoTitle: "Pinguin Pluche live luisteren | {brand}",
    seoDescription: "Pinguin Pluche live luisteren: Rustige, toegankelijke muziek binnen het alternatieve radioaanbod.",
    seoText: "Pinguin Pluche biedt een zachtere luisterrichting binnen de verschillende Pinguin-kanalen. Het is een keuze voor wie de muzikale eigenheid van Pinguin zoekt zonder een overheersend stevig rockgeluid.",
    metadata: [
      {
        type: "triton-track",
        mount: "SP_R2591410_SC"
      }
    ]
  },

  {
    id: "pinguinworld",
    name: "Pinguin World",
    country: "NL",
    mark: "Pinguin World",
    logo: "/assets/radio/logos/pinguinworld.svg",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/SP_R2591417_SC.mp3",
    accent: "#2c8a78",
    rgb: "44,138,120",
    genres: [],
    seoTitle: "Pinguin World live luisteren | {brand}",
    seoDescription: "Pinguin World live luisteren: De wereldgerichte muziekselectie van Pinguin Radio.",
    seoText: "Pinguin World is een apart muziekkanaal in het Pinguin-netwerk. Het biedt luisteraars de mogelijkheid om verder te kijken dan de reguliere indie- en rockselecties.",
    metadata: [
      {
        type: "triton-track",
        mount: "SP_R2591417_SC"
      }
    ]
  },

  {
    id: "pinguinfiesta",
    name: "Pinguin Fiesta",
    country: "NL",
    mark: "Pinguin Fiesta",
    logo: "/assets/radio/logos/pinguinfiesta.svg",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/SP_R2292843_SC.mp3",
    accent: "#e37535",
    rgb: "227,117,53",
    genres: [
      "feest-radio"
    ],
    seoTitle: "Pinguin Fiesta live luisteren | {brand}",
    seoDescription: "Pinguin Fiesta live luisteren: Een feestelijk alternatief binnen de Pinguin-kanalen.",
    seoText: "Pinguin Fiesta biedt een eigen luisterrichting voor wie een levendiger muziekselectie zoekt. Het kanaal maakt deel uit van de afzonderlijke digitale muziekstreams van Pinguin Radio.",
    metadata: [
      {
        type: "triton-track",
        mount: "SP_R2292843_SC"
      }
    ]
  },

  {
    id: "pinguinshowcase",
    name: "Pinguin Showcase",
    country: "NL",
    mark: "Pinguin Showcase",
    logo: "/assets/radio/logos/pinguinshowcase.svg",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/SP_R3045093_SC.mp3",
    accent: "#4c6b93",
    rgb: "76,107,147",
    genres: [],
    seoTitle: "Pinguin Showcase live luisteren | {brand}",
    seoDescription: "Pinguin Showcase live luisteren: Een afzonderlijke muziekselectie uit het Pinguin Radio-netwerk.",
    seoText: "Pinguin Showcase is een digitaal Pinguin-kanaal met een eigen muziekselectie. Het is bedoeld als aanvullende ontdekplek naast de vaste indie-, pop- en rockkanalen.",
    metadata: [
      {
        type: "triton-track",
        mount: "SP_R3045093_SC"
      }
    ]
  },

  {
    id: "pinguinvintage",
    name: "Pinguin Vintage",
    country: "NL",
    mark: "Pinguin Vintage",
    logo: "/assets/radio/logos/pinguinvintage.svg",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/SP_R4017895_SC.mp3",
    accent: "#a77d47",
    rgb: "167,125,71",
    genres: [],
    seoTitle: "Pinguin Vintage live luisteren | {brand}",
    seoDescription: "Pinguin Vintage live luisteren: Muziekherinneringen uit het eigenzinnige Pinguin Radio-aanbod.",
    seoText: "Pinguin Vintage biedt een aanvullende keuze voor liefhebbers van muziek met een terugblikkend karakter. Het kanaal heeft een eigen stream naast Pinguin Classics en de actuele indie-selectie.",
    metadata: [
      {
        type: "triton-track",
        mount: "SP_R4017895_SC"
      }
    ]
  },

  {
    id: "veronicarock",
    name: "Radio Veronica Rock Radio",
    country: "NL",
    mark: "Radio Veronica Rock ",
    logo: "/assets/radio/logos/veronicarock.svg",
    stream: "https://playerservices.streamtheworld.com/api/livestream-redirect/SRGSTR11.mp3",
    accent: "#cf212c",
    rgb: "207,33,44",
    genres: [
      "rock-radio"
    ],
    seoTitle: "Radio Veronica Rock Radio live luisteren | {brand}",
    seoDescription: "Radio Veronica Rock Radio live luisteren: Gitaarmuziek en rockhits van Veronica.",
    seoText: "Rock Radio is een digitaal themakanaal van Radio Veronica met een focus op rockmuziek. Het biedt een gerichte luisterkeuze naast de reguliere Veronica-uitzending met muziek uit verschillende genres.",
    metadata: [
      {
        type: "be",
        station: "veronicarock"
      }
    ]
  },

  {
    id: "qmusicnl",
    name: "Qmusic Nederlandstalig",
    country: "NL",
    mark: "Qmusic Nederlandstal",
    logo: "/assets/radio/logos/qmusicnl.svg",
    stream: "https://stream.qmusic.nl/nederlandstalig/mp3",
    accent: "#df235d",
    rgb: "223,35,93",
    genres: [
      "nederlandstalige-radio"
    ],
    seoTitle: "Qmusic Nederlandstalig live luisteren | {brand}",
    seoDescription: "Qmusic Nederlandstalig live luisteren: Een Qmusic-kanaal voor muziek in de Nederlandse taal.",
    seoText: "Qmusic Nederlandstalig richt zich op Nederlandstalige liedjes. Het digitale kanaal heeft een eigen muziekselectie naast de gewone Qmusic-uitzending en de andere Nederlandse Qmusic-themakanalen.",
    metadata: [
      {
        type: "be",
        station: "qmusicnl"
      }
    ]
  }

];


/* End of bundled station catalog */

