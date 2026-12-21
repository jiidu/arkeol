/*
  Arkeol v0.3.5 · Copyright (C) 2026 JP Hakoluoto
  Free software under the GNU GPL v3 or later, with an attribution term (see LICENSE and NOTICE).
*/
'use strict';
/* =========================================================== lore data */
const PAPERS = [
  {
    who: { en: 'Newspaper clipping, Vaskikylä Gazette', fi: 'Lehtileike, Vaskikylän Sanomat' },
    body: {
      en: 'THE SILENCE SPREADS\nRadios fell quiet yesterday at 4:12. Authorities urge everyone to stay indoors and to avoid looking at the sky until…',
      fi: 'HILJAISUUS LEVIÄÄ\nRadiot vaikenivat eilen kello 4.12. Viranomaiset kehottavat pysymään sisätiloissa ja välttämään taivaalle katsomista, kunnes…',
    },
  },
  {
    who: { en: 'Diary, Prof. Elina Varjo', fi: 'Päiväkirja, prof. Elina Varjo' },
    body: {
      en: '14.3.2009\nThere are hieroglyphs on the walls of the shaft, though we are thousands of kilometres from the Nile. Our guide refused to give his name. He only smiled.',
      fi: '14.3.2009\nKuilun seinissä on hieroglyfejä, vaikka olemme tuhansien kilometrien päässä Niililtä. Opas kieltäytyi kertomasta nimeään. Hän vain hymyili.',
    },
  },
  {
    who: { en: 'Letter', fi: 'Kirje' },
    body: {
      en: 'Dear Grandma,\nDown here there are pretty stones that sparkle in the dark. Dad says they are diamonds but you are not allowed to eat them. Miss you.\nlove, Aino, 8',
      fi: 'Rakas mummi.\nTäällä alhaalla on kauniita kiviä jotka kimaltaa pimeässä. Isä sanoo että ne on timantteja mutta niitä ei saa syödä. Ikävä.\nt. Aino 8 v',
    },
  },
  {
    who: { en: 'Receipt, Vaskikylä General Store', fi: 'Kuitti, Vaskikylän Kauppa' },
    body: {
      en: 'AA batteries 4 pcs ...... 5.90\nRope 20 m ............. 12.50\nTinned beans 3 pcs ..... 2.85\nC90 cassette ........... 1.99\nTOTAL €23.24\nTHANK YOU FOR VISITING',
      fi: 'Paristot AA 4 kpl ....... 5,90\nKöysi 20 m ............. 12,50\nSäilykepapu 3 kpl ....... 2,85\nC-kasetti 90 min ........ 1,99\nYHTEENSÄ 23,24 €\nKIITOS KÄYNNISTÄ',
    },
  },
  {
    who: { en: 'Diary, Prof. Elina Varjo', fi: 'Päiväkirja, prof. Elina Varjo' },
    body: {
      en: '22.3.2009\nThird layer. The spiders spit something that eats through boot leather. Lindqvist lost two fingers. The guide sold him new gloves. Where did he get them?',
      fi: '22.3.2009\nKolmas kerros. Hämähäkit sylkevät jotain, mikä syö saappaannahan läpi. Lindqvist menetti kaksi sormea. Opas myi hänelle uudet hanskat. Mistä hän ne sai?',
    },
  },
  {
    who: { en: 'Shift log, mine 4', fi: 'Vuoropäiväkirja, kaivos 4' },
    body: {
      en: 'Shift 113.\nWe heard howling again from below the layer. Wolves do not belong here. None of this belongs here.',
      fi: 'Vuoro 113.\nKuulimme taas ulvontaa kerroksen alta. Sudet eivät kuulu tänne. Mikään tästä ei kuulu tänne.',
    },
  },
  {
    who: { en: 'Crumpled letter', fi: 'Rypistynyt kirje' },
    body: {
      en: '…if you find this, know that I waited at the gate for as long as the lamp oil lasted.\nYours, J.',
      fi: '…jos löydät tämän, tiedä että odotin portilla niin kauan kuin lamppuöljyä riitti.\nSinun, J.',
    },
  },
  {
    who: { en: 'Piece of a warning sign', fi: 'Varoituskyltin pala' },
    body: {
      en: '…DO NOT STEP ON SEAMED TILES.\nI repeat: DO NOT ST—',
      fi: '…ÄLÄ ASTU SAUMALLISILLE LAATOILLE.\nToistan: ÄLÄ AS—',
    },
  },
  {
    who: { en: 'School notebook, geography', fi: 'Koulun vihko, maantieto' },
    body: {
      en: 'Question 4. What was on the surface of the earth?\nAnswer: Sky, sea, wind and shops.',
      fi: 'Kysymys 4. Mitä oli maan pinnalla?\nVastaus: Taivas, meri, tuuli ja kauppoja.',
    },
    red: { en: 'Good! A+', fi: 'Hyvä! 9+' },
  },
  {
    who: { en: 'Diary, Prof. Elina Varjo', fi: 'Päiväkirja, prof. Elina Varjo' },
    body: {
      en: '2.4.2009\nWe found a chamber whose bricks are older than any dynasty we know. Inside, of all things, was a cassette player. The mural shows a digger wearing a hat just like mine.',
      fi: '2.4.2009\nLöysimme kammion, jonka tiilet ovat vanhempia kuin yksikään tuntemamme dynastia. Sisällä oli silti kasettisoitin. Seinämaalauksessa on kaivaja, jolla on hattu kuin minulla.',
    },
  },
  {
    who: { en: 'Train ticket', fi: 'Junalippu' },
    body: {
      en: 'Northern Line\nHelsinki → Vaskikylä\nDep. 12.6. 07:40\nCar 3, seat 41\nKEEP THIS TICKET FOR THE JOURNEY',
      fi: 'Pohjoinen rata\nHelsinki → Vaskikylä\nMeno 12.6. klo 7.40\nVaunu 3, paikka 41\nTALLETA LIPPU MATKAN AJAN',
    },
  },
  {
    who: { en: 'Diary, Prof. Elina Varjo', fi: 'Päiväkirja, prof. Elina Varjo' },
    body: {
      en: 'The guide says the shaft has no bottom, only the next layer. He says this cheerfully.\nI leave this note for the next digger. For you.',
      fi: 'Opas sanoo, että kuilulla ei ole pohjaa, vain seuraava kerros. Hän sanoo tämän iloisesti.\nJätän tämän muistiinpanon seuraavalle kaivajalle. Sinulle.',
    },
  },
  {
    who: { en: 'Field notebook, J.H.', fi: 'Kenttämuistikirja, J.H.' },
    body: {
      en: 'Day 1.\nLeft the lake town on the morning train. The ice on Kallavesi was still grey at the edges. Mother packed rye bread and told me to keep my scarf on underground. As if it is cold down there.',
      fi: 'Päivä 1.\nLähdin kotikaupungista aamujunalla. Kallaveden jää oli vielä reunoilta harmaata. Äiti pakkasi ruisleipää ja käski pitää kaulahuivin kaulassa maan alla. Ihan kuin siellä olisi kylmä.',
    },
  },
  {
    who: { en: 'Notebook, Zainab Bello (Lagos)', fi: 'Muistikirja, Zainab Bello (Lagos)' },
    body: {
      en: 'Day 9.\nThe radio picks up a station that has not broadcast since 1974. Highlife music, and between the songs a man reading out depths: forty metres, eighty, a hundred and twenty.\nHe reads out our depth before we reach it.',
      fi: 'Päivä 9.\nRadio löytää aseman, joka ei ole lähettänyt mitään vuoden 1974 jälkeen. Highlife-musiikkia, ja kappaleiden välissä mies lukee syvyyksiä: neljäkymmentä metriä, kahdeksankymmentä, satakaksikymmentä.\nHän lukee syvyytemme ennen kuin pääsemme sinne.',
    },
  },
  {
    who: { en: 'Postcard with a tower on a hill', fi: 'Postikortti, kuvassa torni mäellä' },
    body: {
      en: 'Greetings from the market square!\nBought a kalakukko from the old lady by the clock. It is in my rucksack, wrapped in newspaper. Do NOT tell my brother, he will want half.\n– M.',
      fi: 'Terveisiä torilta!\nOstin kalakukon kellon vierestä siltä vanhalta rouvalta. Se on repussa sanomalehteen käärittynä. ÄLÄ kerro veljelleni, hän haluaa puolet.\n– M.',
    },
  },
  {
    who: { en: "Recipe card, someone's grandmother", fi: 'Reseptikortti, jonkun mummo' },
    body: {
      en: 'KALAKUKKO\nVendace and a little fat pork inside a thick rye crust. Bake slowly, five or six hours, until the crust knocks like a door.\nKeeps for days. Good for long journeys.',
      fi: 'KALAKUKKO\nMuikkuja ja vähän läskiä paksun ruiskuoren sisään. Paista hitaasti viisi kuusi tuntia, kunnes kuori kopisee kuin ovi.\nSäilyy päiviä. Hyvää pitkille matkoille.',
    },
    unlock: 'kalakukko',
  },
  {
    who: { en: 'Letter, E. Lindqvist to Prof. Elina Varjo', fi: 'Kirje, E. Lindqvist prof. Elina Varjolle' },
    body: {
      en: 'Professor,\nthe guide asked me about my home town today. He knew the name of my street in Uppsala, and that the bakery on the corner opens at six. I never told him where I am from.\nI am sleeping with the lamp on.',
      fi: 'Professori,\nopas kysyi minulta tänään kotikaupungistani. Hän tiesi kotikatuni nimen Uppsalassa, ja että kulman leipomo aukeaa kuudelta. En ole koskaan kertonut hänelle, mistä olen kotoisin.\nNukun lamppu päällä.',
    },
  },
  {
    who: { en: 'Ticket, lake steamer', fi: 'Lippu, järvilaiva' },
    body: {
      en: 'Passenger harbour → Rauhalahti\nSummer cruise 2007\nAdult 1 · Coffee included\nPLEASE KEEP YOUR TICKET UNTIL THE END OF THE CRUISE',
      fi: 'Matkustajasatama → Rauhalahti\nKesäristeily 2007\nAikuinen 1 · Kahvi sisältyy\nSÄILYTÄ LIPPU RISTEILYN LOPPUUN ASTI',
    },
  },
  {
    who: { en: 'Newspaper clipping, a local paper', fi: 'Lehtileike, paikallislehti' },
    body: {
      en: 'DANCE FESTIVAL FILLS THE MARKET SQUARE\nThousands gathered under the summer sky. The organisers promise even more next year, "unless the sky has other plans", joked the festival director.',
      fi: 'TANSSIJUHLAT TÄYTTIVÄT TORIN\nTuhannet kokoontuivat kesäisen taivaan alle. Järjestäjät lupaavat ensi vuonna vielä enemmän, "ellei taivaalla ole muita suunnitelmia", vitsaili festivaalin johtaja.',
    },
  },
  {
    who: { en: 'Field notebook, J.H. (last page)', fi: 'Kenttämuistikirja, J.H. (viimeinen sivu)' },
    body: {
      en: 'If you are reading this, you made it further than I did.\nTell my mother by the lake that I kept my scarf on. Tell whoever finds my camera that the photographs are under the third lantern.\nThe guide is not a man.',
      fi: 'Jos luet tätä, pääsit pidemmälle kuin minä.\nKerro äidilleni järven rannalle, että pidin kaulahuivin kaulassa. Kerro sille, joka löytää kamerani, että valokuvat ovat kolmannen lyhdyn alla.\nOpas ei ole ihminen.',
    },
  },
  {
    who: { en: 'Scrap of paper, in pencil', fi: 'Paperinpala, lyijykynällä' },
    body: {
      en: 'Reijo the scrap man says he came down here to look for his lost car keys in 2008. He found the keys. He just never found the way back up. "Not that I looked very hard," he says.',
      fi: 'Romu-Reijo sanoo tulleensa tänne etsimään hukattuja autonavaimiaan vuonna 2008. Avaimet löytyivät. Tietä takaisin ylös ei. "En kyllä kovin tosissani etsinytkään", hän sanoo.',
    },
  },
  {
    who: { en: 'Dagbok, Dr. Ingrid Solberg (Bergen)', fi: 'Dagbok, Dr. Ingrid Solberg (Bergen)' },
    body: {
      en: 'Dag 6.\nTrappene fortsetter nedover. Vi har talt 4 112 trinn. Lampen til Henrik slukket i går, men han sier han fremdeles ser lys der nede.\nHan smiler hele tiden nå.',
      fi: 'Dag 6.\nTrappene fortsetter nedover. Vi har talt 4 112 trinn. Lampen til Henrik slukket i går, men han sier han fremdeles ser lys der nede.\nHan smiler hele tiden nå.',
    },
    minLv: 2,
  },
  {
    who: { en: 'Carnet, M. Dubois (Lyon)', fi: 'Carnet, M. Dubois (Lyon)' },
    body: {
      en: "12 juin.\nLes peintures sur la paroi bougent quand on ne les regarde pas. Hier, j'ai compté trois chasseurs. Aujourd'hui, il y en a quatre.\nLe quatrième porte mon chapeau.",
      fi: "12 juin.\nLes peintures sur la paroi bougent quand on ne les regarde pas. Hier, j'ai compté trois chasseurs. Aujourd'hui, il y en a quatre.\nLe quatrième porte mon chapeau.",
    },
    minLv: 3,
  },
  {
    who: { en: 'Diário, Ana Lúcia Ferreira (Porto)', fi: 'Diário, Ana Lúcia Ferreira (Porto)' },
    body: {
      en: 'Na mesma camada de terra: uma moeda romana, um telemóvel de 2006 e uma lata de refrigerante de 2087.\nO tempo aqui em baixo não corre. Escorrega.',
      fi: 'Na mesma camada de terra: uma moeda romana, um telemóvel de 2006 e uma lata de refrigerante de 2087.\nO tempo aqui em baixo não corre. Escorrega.',
    },
    minLv: 3,
  },
  {
    who: { en: 'R.O., Tallinn', fi: 'R.O., Tallinn' },
    body: {
      en: 'Ära usalda giidi.\nTa ei maga kunagi. Ta ei söö kunagi.\nTa lihtsalt ootab, et me sügavamale läheksime.',
      fi: 'Ära usalda giidi.\nTa ei maga kunagi. Ta ei söö kunagi.\nTa lihtsalt ootab, et me sügavamale läheksime.',
    },
    minLv: 4,
  },
  {
    who: { en: 'E.L., Uppsala', fi: 'E.L., Uppsala' },
    body: {
      en: 'Vi hittade en riddarrustning här nere, fyrtio meter under en parkeringsplats.\nDen var varm inuti.',
      fi: 'Vi hittade en riddarrustning här nere, fyrtio meter under en parkeringsplats.\nDen var varm inuti.',
    },
    minLv: 4,
  },
  {
    who: { en: 'Feldbuch, Hans-Peter Kühn (Leipzig)', fi: 'Feldbuch, Hans-Peter Kühn (Leipzig)' },
    body: {
      en: 'Schicht 5.\nDie Uhr bleibt immer um 4:12 stehen. Alle Uhren. Auch die neue.\nIch höre Kinder singen. Hier unten gibt es keine Kinder.',
      fi: 'Schicht 5.\nDie Uhr bleibt immer um 4:12 stehen. Alle Uhren. Auch die neue.\nIch höre Kinder singen. Hier unten gibt es keine Kinder.',
    },
    minLv: 5,
  },
  {
    who: { en: 'ノート、K. 田中（大阪）', fi: 'ノート、K. 田中（大阪）' },
    body: {
      en: '第七層。\n地図が合わない。昨日掘ったトンネルが、今日はない。\n誰かが壁の中から名前を呼んでいる。\n私の名前ではない。',
      fi: '第七層。\n地図が合わない。昨日掘ったトンネルが、今日はない。\n誰かが壁の中から名前を呼んでいる。\n私の名前ではない。',
    },
    minLv: 6,
  },
  {
    who: { en: 'Dziennik, prof. Aleksander Nowak (Kraków)', fi: 'Dziennik, prof. Aleksander Nowak (Kraków)' },
    body: {
      en: 'Warstwa dziewiąta.\nŚciany są ciepłe. Coś tam oddycha, powoli, jakby spało.\nNie budźcie go.',
      fi: 'Warstwa dziewiąta.\nŚciany są ciepłe. Coś tam oddycha, powoli, jakby spało.\nNie budźcie go.',
    },
    minLv: 7,
  },
  {
    who: { en: 'Night shift log, mine 4', fi: 'Yövuoron päiväkirja, kaivos 4' },
    body: {
      en: 'Shift 140.\nThe night crew came up one man short. Nobody can remember who he was.\nHis helmet is still on the hook. It is still wet.',
      fi: 'Vuoro 140.\nYövuoro nousi ylös yhtä miestä vajaana. Kukaan ei muista, kuka hän oli.\nHänen kypäränsä roikkuu yhä naulakossa. Se on yhä märkä.',
    },
    minLv: 1,
  },
  {
    who: { en: "Child's drawing, in crayon", fi: 'Lapsen piirustus, vahaliiduilla' },
    body: {
      en: 'A smiling man with too many teeth, standing at the bottom of a hole.\nWritten underneath:\nHE SAYS THE DARK IS WARM',
      fi: 'Hymyilevä mies, jolla on liikaa hampaita, seisoo kuopan pohjalla.\nAlle kirjoitettu:\nHÄN SANOO ETTÄ PIMEÄ ON LÄMMIN',
    },
    minLv: 2,
  },
  {
    who: {
      en: 'Note on strange smooth paper, dated 2087',
      fi: 'Viesti oudon sileällä paperilla, päivätty 2087',
    },
    body: {
      en: 'To whoever finds this in the past:\ndo not let them dig past the twelfth layer.\nWe did. That is why there is a 2087 and not a 2088.',
      fi: 'Sille, joka löytää tämän menneisyydestä:\nälkää antako heidän kaivaa kahdennentoista kerroksen ohi.\nMe kaivoimme. Siksi on vuosi 2087 mutta ei vuotta 2088.',
    },
    minLv: 3,
  },
  {
    who: { en: 'Parchment, anno 1543', fi: 'Pergamentti, anno 1543' },
    body: {
      en: 'In the yeare of our Lorde 1543 we didde finde a tunnell lit by glasse that burned without fyre, and a little boxe that spake in many tongues and played musick.',
      fi: 'Herran vuonna 1543 löysimme käytävän, jota valaisi lasi joka paloi ilman tulta, sekä pienen laatikon, joka puhui monin kielin ja soitti soittoa.',
    },
    minLv: 4,
  },
  {
    who: { en: 'Torn page, Prof. Elina Varjo', fi: 'Revitty sivu, prof. Elina Varjo' },
    body: {
      en: 'We stopped counting the days.\nLindqvist sleeps with his eyes open. Sometimes he answers questions nobody asked.\nThe guide brought us cake. Where did he get cake?',
      fi: 'Lakkasimme laskemasta päiviä.\nLindqvist nukkuu silmät auki. Joskus hän vastaa kysymyksiin, joita kukaan ei kysynyt.\nOpas toi meille kakkua. Mistä hän sai kakkua?',
    },
    minLv: 6,
  },
  {
    who: { en: 'Scratched into a tin plate', fi: 'Raapustettu peltilautaseen' },
    body: {
      en: 'IF THE LIGHT GOES OUT\nDO NOT ANSWER\nWHEN IT USES MY VOICE',
      fi: 'JOS VALO SAMMUU\nÄLÄ VASTAA\nKUN SE KÄYTTÄÄ MINUN ÄÄNTÄNI',
    },
    minLv: 8,
  },
  {
    who: { en: 'Field diary, Dr. Nadia Farouk (Cairo)', fi: 'Kenttäpäiväkirja, tri Nadia Farouk (Kairo)' },
    body: {
      en: 'Saqqara, 1998.\nOn a limestone flake from the workers\' village someone wrote, 3,800 years ago: "Sabu the trader. Ropes, lamps, bread. Do not haggle, he remembers."\nYesterday, forty metres under a car park in the north, I bought a rope from a man called Sabu. He did not let me haggle.',
      fi: 'Saqqara, 1998.\nTyöläiskylän kalkkikivisiruun joku kirjoitti 3 800 vuotta sitten: "Kauppias Sabu. Köysiä, lamppuja, leipää. Älä tingi, hän muistaa."\nEilen, neljäkymmentä metriä pohjoisen parkkipaikan alla, ostin köyden mieheltä nimeltä Sabu. Hän ei antanut minun tinkiä.',
    },
    minLv: 2,
  },
  {
    who: { en: 'دفتر، د. نادية فاروق (القاهرة)', fi: 'دفتر، د. نادية فاروق (القاهرة)' },
    body: {
      en: 'الطبقة السابعة.\nوجدت غرفة دفن بلا مومياء.\nعلى الجدار مكتوب: «خرج ليشتري الخبز».\nالحبر لا يزال رطبًا.',
      fi: 'الطبقة السابعة.\nوجدت غرفة دفن بلا مومياء.\nعلى الجدار مكتوب: «خرج ليشتري الخبز».\nالحبر لا يزال رطبًا.',
    },
    minLv: 4,
  },
  {
    who: { en: 'Ostracon, Deir el-Medina (translated)', fi: 'Ostrakoni, Deir el-Medina (käännös)' },
    body: {
      en: 'Year 7 of the king, third month of the flood.\nThe chisel broke again. The scribe says dig deeper. The scribe never digs.\nAt the bottom of tomb nine there is a door that is not on the plans. Nobody will open it. I left my bread in front of it. In the morning the bread was gone, and there was a coin I do not recognise.',
      fi: 'Kuninkaan 7. vuosi, tulvakauden kolmas kuukausi.\nTaltta katkesi taas. Kirjuri käskee kaivaa syvemmälle. Kirjuri ei koskaan kaiva.\nHaudan yhdeksän pohjalla on ovi, jota ei ole piirustuksissa. Kukaan ei suostu avaamaan sitä. Jätin leipäni sen eteen. Aamulla leipä oli poissa, ja tilalla oli kolikko, jota en tunnista.',
    },
    minLv: 3,
  },
  {
    who: { en: 'Carnet, Amadou Traoré (Bamako)', fi: 'Carnet, Amadou Traoré (Bamako)' },
    body: {
      en: "Les manuscrits de Tombouctou parlent d'une ville sous le sable où l'on garde les étoiles dans des jarres.\nJe l'ai trouvée. Les jarres sont vides.\nQuelqu'un a libéré les étoiles, ou bien elles sont parties toutes seules.",
      fi: "Les manuscrits de Tombouctou parlent d'une ville sous le sable où l'on garde les étoiles dans des jarres.\nJe l'ai trouvée. Les jarres sont vides.\nQuelqu'un a libéré les étoiles, ou bien elles sont parties toutes seules.",
    },
    minLv: 3,
  },
  {
    who: { en: 'Letter, Amadou Traoré to his daughter', fi: 'Kirje, Amadou Traoré tyttärelleen' },
    body: {
      en: 'Aïssata,\nyour grandfather was right: the griots knew about the layers long before us. There is a song for each one. I have learnt them as far as the ninth. After that the song has no words, only humming.\nI hum it when I am afraid, and the dark listens politely.',
      fi: 'Aïssata,\nisoisäsi oli oikeassa: griotit tiesivät kerroksista kauan ennen meitä. Jokaiselle on oma laulunsa. Olen oppinut ne yhdeksänteen asti. Sen jälkeen laulussa ei ole sanoja, vain hyräilyä.\nHyräilen sitä, kun pelkään, ja pimeä kuuntelee kohteliaasti.',
    },
    minLv: 4,
  },
  {
    who: {
      en: 'Field notebook, Dr. Tendai Moyo (Harare)',
      fi: 'Kenttämuistikirja, tri Tendai Moyo (Harare)',
    },
    body: {
      en: 'Layer 5.\nA soapstone bird on a pillar, just like the birds of Great Zimbabwe. But this one is turned to look down, not up.\nThe old men in Masvingo told me the birds watch the sky for the ancestors. I wonder what this one is watching for.',
      fi: 'Kerros 5.\nVuolukivinen lintu pylvään päällä, aivan kuin Suur-Zimbabwen linnut. Mutta tämä on käännetty katsomaan alas eikä ylös.\nMasvingon vanhat miehet kertoivat, että linnut tähyilevät taivaalta esi-isiä. Mietin, mitä tämä odottaa.',
    },
    minLv: 4,
  },
  {
    who: { en: 'Diary, Abebe Tesfaye (Addis Ababa)', fi: 'Päiväkirja, Abebe Tesfaye (Addis Abeba)' },
    body: {
      en: 'In Lalibela the churches were carved downwards out of a single rock, roof first. Here someone did the same, but never stopped. Eleven floors of church, each smaller and older than the last.\nOn the lowest one there is a tiny door, the size of a hand. I knocked. Someone knocked back.',
      fi: 'Lalibelassa kirkot hakattiin alaspäin yhdestä kalliosta, katto ensin. Täällä joku teki samoin, mutta ei koskaan lopettanut. Yksitoista kerrosta kirkkoa, jokainen edellistä pienempi ja vanhempi.\nAlimmassa on pikkuruinen ovi, kämmenen kokoinen. Koputin. Joku koputti takaisin.',
    },
    minLv: 5,
  },
  {
    who: { en: 'Daftari, Zawadi Mwangi (Mombasa)', fi: 'Daftari, Zawadi Mwangi (Mombasa)' },
    body: {
      en: 'Bibi alisema bahari ina mlango chini ya mchanga.\nNimeupata. Unanuka chumvi na karafuu.\nNikiweka sikio ukutani, nasikia mawimbi ya Lamu, ingawa tuko mbali sana na pwani.',
      fi: 'Bibi alisema bahari ina mlango chini ya mchanga.\nNimeupata. Unanuka chumvi na karafuu.\nNikiweka sikio ukutani, nasikia mawimbi ya Lamu, ingawa tuko mbali sana na pwani.',
    },
    minLv: 3,
  },
  {
    who: { en: 'Libreta, Inés Quispe (Cusco)', fi: 'Libreta, Inés Quispe (Cusco)' },
    body: {
      en: 'Encontramos un quipu larguísimo, de nudos oscuros.\nNo cuenta llamas ni maíz. Cuenta hacia atrás.\nQuedan once nudos.',
      fi: 'Encontramos un quipu larguísimo, de nudos oscuros.\nNo cuenta llamas ni maíz. Cuenta hacia atrás.\nQuedan once nudos.',
    },
    minLv: 5,
  },
  {
    who: {
      en: 'Notebook, Batbayar Ganbold (Ulaanbaatar)',
      fi: 'Muistikirja, Batbayar Ganbold (Ulaanbaatar)',
    },
    body: {
      en: 'My grandfather taught me throat singing on the steppe: two notes from one mouth. I sang down the shaft to measure the depth by the echo.\nThe echo came back with three notes.',
      fi: 'Isoisäni opetti minulle kurkkulaulua aroilla: kaksi säveltä yhdestä suusta. Lauloin kuiluun mitatakseni syvyyden kaiusta.\nKaiku palasi kolmella sävelellä.',
    },
    minLv: 2,
  },
  {
    who: { en: 'Survey log, Unit 7, Mars, sol 2214', fi: 'Kartoitusloki, yksikkö 7, Mars, sooli 2214' },
    body: {
      en: 'Drill core at 40 m: basalt, ice, basalt, and a layer the spectrometer insists is rye bread.\nAt 52 m: a tin plate. Scratched into it, in English: IF THE LIGHT GOES OUT.\nNobody has ever been on Mars before us. Officially.',
      fi: 'Porasydän 40 metristä: basalttia, jäätä, basalttia ja kerros, jota spektrometri väittää ruisleiväksi.\n52 metrissä: peltilautanen. Siihen raapustettu englanniksi: IF THE LIGHT GOES OUT.\nKukaan ei ole koskaan ollut Marsissa ennen meitä. Virallisesti.',
    },
    minLv: 6,
  },
  {
    who: { en: 'Audio transcript, Station Lumi, Europa', fi: 'Äänilitterointi, Lumi-asema, Europa' },
    body: {
      en: 'Thirty kilometres of ice above us, Jupiter somewhere beyond it.\n03:12 The hydrophone picks up a melody under the ice. Harmonica, says the computer. 87 % certain.\n03:14 The melody stops. Something taps on the hull three times. Politely.',
      fi: 'Kolmekymmentä kilometriä jäätä yläpuolellamme, Jupiter jossain sen takana.\n03.12 Hydrofoni poimii jään alta melodian. Huuliharppu, sanoo tietokone. 87 % varmuudella.\n03.14 Melodia lakkaa. Jokin koputtaa runkoa kolme kertaa. Kohteliaasti.',
    },
    minLv: 5,
  },
  {
    who: { en: 'Postcard from Titan, Kraken Mare', fi: 'Postikortti Titanilta, Kraken Mare' },
    body: {
      en: 'Wish you were here! The methane rain is lovely this time of year.\nWent digging under the dunes and found a staircase. Counted 4,112 steps. Someone had left a lantern at the bottom. Still warm.\nLove, K.',
      fi: 'Kunpa olisit täällä! Metaanisade on ihanaa tähän aikaan vuodesta.\nKävin kaivamassa dyynien alla ja löysin portaat. Laskin 4 112 askelmaa. Joku oli jättänyt pohjalle lyhdyn. Vielä lämmin.\nRakkain terveisin, K.',
    },
    minLv: 7,
  },
  {
    who: { en: 'Radio message, origin Kepler-442 (decoded)', fi: 'Radioviesti, lähde Kepler-442 (purettu)' },
    body: {
      en: 'Translation (uncertain):\nWe dug too. We found the layers too.\nAt the bottom we found your layers.\nHello.',
      fi: 'Käännös (epävarma):\nMekin kaivoimme. Mekin löysimme kerrokset.\nPohjalta löysimme teidän kerroksenne.\nHei.',
    },
    minLv: 6,
    al: 'WE ALSO DUG WE ALSO FOUND THE LAYERS AT THE BOTTOM WE FOUND YOUR LAYERS HELLO',
  },
  {
    who: { en: 'Stone tablet, unknown script', fi: 'Kivitaulu, tuntematon kirjoitus' },
    body: {
      en: 'Translation (very uncertain):\nThe merchant is older than the stars.\nHe is very bad at prices.',
      fi: 'Käännös (hyvin epävarma):\nKauppias on vanhempi kuin tähdet.\nHän on hyvin huono hinnoissa.',
    },
    minLv: 4,
    al: 'THE MERCHANT IS OLDER THAN THE STARS HE IS VERY BAD AT PRICES',
  },
  {
    who: { en: 'Glowing sheet, no author', fi: 'Hehkuva arkki, ei kirjoittajaa' },
    body: {
      en: 'Translation failed.\nThe letters rearrange themselves when nobody is looking.\nOne of them is shaped like your house.',
      fi: 'Käännös epäonnistui.\nKirjaimet järjestyvät uudelleen, kun kukaan ei katso.\nYksi niistä on kotisi muotoinen.',
    },
    minLv: 8,
    al: 'XORR VEL THUUN AKKA MIRR OSSU VEL VEL QIRR',
  },
  {
    who: { en: 'Notebook, E. Lindqvist', fi: 'Muistikirja, E. Lindqvist' },
    body: {
      en: 'On layer six there is a room that is bigger on the inside than the hill it sits in. I paced it: 212 steps. From outside it is nine metres wide.\nI have decided not to think about this, and so far it is going well.',
      fi: 'Kerroksella kuusi on huone, joka on sisältä suurempi kuin mäki, jonka sisällä se on. Mittasin askelin: 212 askelta. Ulkoa se on yhdeksän metriä leveä.\nPäätin olla ajattelematta asiaa, ja toistaiseksi se sujuu hyvin.',
    },
    minLv: 5,
  },
  {
    who: { en: 'Loose page, Dr. Ingrid Solberg', fi: 'Irtosivu, tri Ingrid Solberg' },
    body: {
      en: 'I saw a colour down here. Not a new shade. A new colour. When I try to remember it, my teeth ache.\nHenrik says he sees it every time he closes his eyes.',
      fi: 'Näin täällä alhaalla värin. En uutta sävyä. Uuden värin. Kun yritän muistaa sen, hampaitani kolottaa.\nHenrik sanoo näkevänsä sen aina, kun sulkee silmänsä.',
    },
    minLv: 6,
  },
  {
    who: { en: 'Field notebook, K. Tanaka', fi: 'Kenttämuistikirja, K. Tanaka' },
    body: {
      en: 'Things we have found that make no sense: a staircase that is longer going down than coming up. A puddle with stars in it, at noon. A door that is warm on both sides. Silence with a texture, like felt.\nThings we have found that make sense: none, since Tuesday.',
      fi: 'Asioita, joita olemme löytäneet ja joissa ei ole järkeä: portaat, jotka ovat alas mentäessä pidemmät kuin ylös tultaessa. Lätäkkö, jossa on tähtiä, keskipäivällä. Ovi, joka on lämmin molemmilta puolilta. Hiljaisuus, jolla on pinta, kuin huopaa.\nAsioita, joissa on järkeä: ei yhtään, tiistain jälkeen.',
    },
    minLv: 4,
  },
  {
    who: { en: 'Scribbled in a margin', fi: 'Raapustettu marginaaliin' },
    body: {
      en: 'What if the cave is not a place but a thought, and we are walking around inside it?\nWhat if it is thinking about us right now?\nBe polite, just in case.',
      fi: 'Entä jos luola ei olekaan paikka vaan ajatus, ja me kävelemme sen sisällä?\nEntä jos se ajattelee meitä juuri nyt?\nOle kohtelias, varmuuden vuoksi.',
    },
    minLv: 3,
  },
  {
    who: { en: 'Diary, Prof. Aleksander Nowak', fi: 'Päiväkirja, prof. Aleksander Nowak' },
    body: {
      en: 'The deep layers do not keep the order of time. The drink can from 2087 lies under the Roman coin.\nPerhaps time down here is not a river but a lake, and we are swimming in it, and the fish are years.',
      fi: 'Syvät kerrokset eivät noudata ajan järjestystä. Vuoden 2087 juomatölkki on roomalaisen kolikon alla.\nEhkä aika ei täällä ole joki vaan järvi, ja me uimme siinä, ja kalat ovat vuosia.',
    },
    minLv: 6,
  },
  {
    who: { en: 'Note pinned to the wall with a hairpin', fi: 'Seinään hiuspinnillä kiinnitetty lappu' },
    body: {
      en: 'Some things down here cannot be understood, only kept company.\nI sat with one of them for an hour. We did not talk. It was nice.\n– A.L.F.',
      fi: 'Joitakin asioita täällä alhaalla ei voi ymmärtää, niille voi vain pitää seuraa.\nIstuin yhden kanssa tunnin. Emme puhuneet. Se oli mukavaa.\n– A.L.F.',
    },
    minLv: 5,
  },
  {
    who: { en: 'Diary, Prof. Elina Varjo', fi: 'Päiväkirja, prof. Elina Varjo' },
    body: {
      en: 'Today Lindqvist asked whether a hole is a thing or the absence of a thing. The old man with the teapot laughed for a full minute.\nI do not know where the old man came from. He knows my name.',
      fi: 'Tänään Lindqvist kysyi, onko kuoppa asia vai asian puuttumista. Vanha mies teekannun kanssa nauroi täyden minuutin.\nEn tiedä, mistä vanha mies tuli. Hän tietää nimeni.',
    },
    minLv: 3,
  },
  {
    who: { en: 'Field notes, Dr. Nadia Farouk', fi: 'Kenttämuistiinpanot, tri Nadia Farouk' },
    body: {
      en: 'Below the third layer some chests breathe. Watch one for a while before you open it.\nThe real ones never blink.',
      fi: 'Kolmannen kerroksen alapuolella jotkin arkut hengittävät. Katso arkkua hetki ennen kuin avaat sen.\nOikeat arkut eivät koskaan räpäytä.',
    },
    minLv: 3,
  },
  {
    who: { en: 'Notebook, E. Lindqvist', fi: 'Muistikirja, E. Lindqvist' },
    body: {
      en: 'When the floor trembles under your boots, do not stand still.\nThe thing in the ground can only feel you while you are standing on it. Jump.',
      fi: 'Kun lattia värisee saappaiden alla, älä jää paikallesi.\nMaan alla oleva olento tuntee sinut vain, kun seisot maassa. Hyppää.',
    },
    minLv: 3,
  },
  {
    who: { en: 'Field card, Zawadi Mwangi', fi: 'Kenttäkortti, Zawadi Mwangi' },
    body: {
      en: 'Scorpions raise their tails before they sting.\nThat is your moment to step back, or to strike first.',
      fi: 'Skorpionit nostavat pyrstönsä ennen kuin pistävät.\nSe on hetkesi perääntyä tai lyödä ensin.',
    },
    minLv: 3,
  },
  {
    who: { en: 'Torn page, K. Tanaka', fi: 'Revitty sivu, K. Tanaka' },
    body: {
      en: 'The little blue lights in the deep are not friendly. If one touches you, your lamp almost goes out.\nPop it, and the light comes back.',
      fi: 'Syvyyksien pienet siniset valot eivät ole ystävällisiä. Jos sellainen koskee sinua, lamppusi melkein sammuu.\nPuhkaise se, niin valo palaa.',
    },
    minLv: 4,
  },
  {
    who: { en: 'Scribbled warning', fi: 'Raapustettu varoitus' },
    body: {
      en: 'THE PURPLE CRACKS ARE DOORS.\nTHE OTHER SIDE HAS EYES IN THE WALLS AND ARMS THAT REACH.\nTAKE THE GIFT. RUN BACK THE SAME WAY.',
      fi: 'VIOLETIT HALKEAMAT OVAT OVIA.\nTOISELLA PUOLELLA ON SILMIÄ SEINISSÄ JA KÄSIVARSIA, JOTKA KURKOTTAVAT.\nOTA LAHJA. JUOKSE TAKAISIN SAMAA TIETÄ.',
    },
    minLv: 4,
  },
  {
    who: { en: 'Note, Prof. Aleksander Nowak', fi: 'Muistiinpano, prof. Aleksander Nowak' },
    body: {
      en: 'The deeper layers belong to other times: cave paintings, Roman columns, rooms of glowing glass.\nTake what glitters. Leave what hums.',
      fi: 'Syvemmät kerrokset kuuluvat muihin aikoihin: luolamaalauksia, roomalaisia pylväitä, hehkuvan lasin huoneita.\nOta mikä kimaltaa. Jätä mikä hurisee.',
    },
    minLv: 5,
  },
  {
    who: { en: 'Diary, Abebe Tesfaye', fi: 'Päiväkirja, Abebe Tesfaye' },
    body: {
      en: 'Layer eight. A cavern so big the lamp could not find the roof. Something huge was breathing up there.\nWe walked through in our socks. Nobody used a bomb.',
      fi: 'Kerros kahdeksan. Niin suuri luola, ettei lamppu löytänyt kattoa. Jokin valtava hengitti siellä ylhäällä.\nKävelimme läpi sukkasillamme. Kukaan ei käyttänyt pommia.',
    },
    minLv: 6,
  },
  {
    who: { en: 'Night note, Dr. Ingrid Solberg', fi: 'Yömuistiinpano, tri Ingrid Solberg' },
    body: {
      en: 'Below the tenth layer the walls bleed. Not water.\nIf you hear your own name whispered behind you, do not turn around. Keep digging.',
      fi: 'Kymmenennen kerroksen alapuolella seinät vuotavat. Ei vettä.\nJos kuulet oman nimesi kuiskattavan takanasi, älä käänny. Jatka kaivamista.',
    },
    minLv: 8,
  },
];
const PHOTOS = [
  { cap: { en: 'Summer 2004, the cabin jetty', fi: 'Kesä 2004, mökkilaituri' }, draw: 'pier' },
  { cap: { en: 'The city before the silence', fi: 'Kaupunki ennen hiljaisuutta' }, draw: 'city' },
  { cap: { en: 'Musti the dog', fi: 'Musti' }, draw: 'dog' },
  { cap: { en: 'Taking the train north', fi: 'Junalla pohjoiseen' }, draw: 'train' },
  { cap: { en: 'The lighthouse, last summer', fi: 'Majakka, viimeinen kesä' }, draw: 'lighthouse' },
  { cap: { en: 'The expedition and the guide, 2009', fi: 'Retkikunta ja opas, 2009' }, draw: 'expedition' },
  { cap: { en: 'The pyramid at dawn', fi: 'Pyramidi aamulla' }, draw: 'pyramid' },
  { cap: { en: 'The fairground', fi: 'Huvipuisto' }, draw: 'wheel' },
  { cap: { en: 'Puijo tower, J.H. 2006', fi: 'Puijon torni, J.H. 2006' }, draw: 'puijo' },
  { cap: { en: 'Steamer on Kallavesi', fi: 'Höyrylaiva Kallavedellä' }, draw: 'steamer' },
  { cap: { en: 'Market square, Saturday', fi: 'Kauppatori, lauantai' }, draw: 'market' },
  { cap: { en: 'J.H. with the camera, layer 3', fi: 'J.H. ja kamera, kerros 3' }, draw: 'jh' },
  {
    cap: { en: 'Looking down the shaft from layer 2', fi: 'Kuiluun alas katsottuna, kerros 2' },
    draw: 'well',
    minLv: 2,
  },
  {
    cap: { en: 'Base camp, layer 4. There were four of us.', fi: 'Perusleiri, kerros 4. Meitä oli neljä.' },
    draw: 'camp5',
    minLv: 3,
  },
  {
    cap: {
      en: 'The stairs on layer 6. We never reached the bottom.',
      fi: 'Portaat kerroksella 6. Emme koskaan päässeet alas asti.',
    },
    draw: 'stairs',
    minLv: 4,
  },
  {
    cap: { en: 'A door at the bottom of tomb nine', fi: 'Ovi haudan yhdeksän pohjalla' },
    draw: 'bigdoor',
    minLv: 4,
  },
  { cap: { en: 'Soapstone bird, looking down', fi: 'Vuolukivilintu katsoo alas' }, draw: 'bird', minLv: 4 },
  {
    cap: {
      en: 'End of the tunnel. All of us were behind the camera.',
      fi: 'Tunnelin pää. Me kaikki olimme kameran takana.',
    },
    draw: 'figure',
    minLv: 5,
  },
  {
    cap: { en: 'Handprints on the ceiling, layer 8', fi: 'Kädenjälkiä katossa, kerros 8' },
    draw: 'hands',
    minLv: 6,
  },
  {
    cap: {
      en: 'The guide. The only photo he ever allowed.',
      fi: 'Opas. Ainoa kuva, jonka hän koskaan salli.',
    },
    draw: 'smile',
    minLv: 6,
  },
  {
    cap: {
      en: 'Flash photo, layer 9. We saw nothing with our own eyes.',
      fi: 'Salamakuva, kerros 9. Omin silmin emme nähneet mitään.',
    },
    draw: 'eyeswall',
    minLv: 7,
  },
  {
    cap: { en: 'Something in the water, layer 10', fi: 'Jotain vedessä, kerros 10' },
    draw: 'tentacle',
    minLv: 8,
  },
];
const ERA = { en: '2000s', fi: '2000-luku' };
const RELICS = [
  {
    id: 'cassette',
    name: { en: 'Cassette player', fi: 'Kasettisoitin' },
    value: 1400,
    desc: {
      en: 'The headphones still dangle from the cord. Side A is labelled "Summer 2003".',
      fi: 'Korvalappukuulokkeet roikkuvat yhä johdon päässä. Kasetin A-puolelle on kirjoitettu "Kesä 2003".',
    },
  },
  {
    id: 'landline',
    name: { en: 'Landline phone', fi: 'Lankapuhelin' },
    value: 1200,
    desc: {
      en: 'The coiled cord has stretched like a spring. Someone stood in a hallway with this for hours, talking.',
      fi: 'Kiertynyt johto on venynyt kuin jousi. Joku seisoi tässä eteisessä tuntikausia ja puhui.',
    },
  },
  {
    id: 'flip',
    name: { en: 'Flip phone', fi: 'Simpukkapuhelin' },
    value: 1600,
    desc: {
      en: 'Snaps open satisfyingly. One unread message is still on the screen.',
      fi: 'Avautuu tyydyttävästi napsahtaen. Näytöllä on yhä yksi lukematon viesti.',
    },
  },
  {
    id: 'cd',
    name: { en: 'Home-burned CD', fi: 'Kotona poltettu CD-levy' },
    value: 800,
    desc: {
      en: 'Marker on the label: "PARTY TUNES VOL. 3". The scratch is where it always skipped.',
      fi: 'Tussilla kirjoitettu: "BILEBIISIT VOL. 3". Pinnassa on naarmu, jonka kohdalla levy hyppäsi aina.',
    },
  },
  {
    id: 'mp3',
    name: { en: 'MP3 player', fi: 'MP3-soitin' },
    value: 1500,
    desc: {
      en: 'It held a thousand songs, and someone picked every one of them.',
      fi: 'Siihen mahtui tuhat kappaletta, ja jokaisen niistä joku oli valinnut itse.',
    },
  },
  {
    id: 'vhs',
    name: { en: 'VHS tape', fi: 'VHS-kasetti' },
    value: 900,
    desc: {
      en: 'The label says "Wedding 2001 – DO NOT RECORD OVER".',
      fi: 'Tarrassa lukee "Häät 2001 – ÄLÄ NAUHOITA PÄÄLLE".',
    },
  },
  {
    id: 'camera',
    name: { en: 'Digital camera', fi: 'Digikamera' },
    value: 1800,
    desc: {
      en: 'There are 412 photos on the memory card. The batteries died long ago.',
      fi: 'Muistikortilla on 412 kuvaa. Paristot ovat olleet tyhjinä pitkään.',
    },
  },
  {
    id: 'pad',
    name: { en: 'Game controller', fi: 'Peliohjain' },
    value: 1300,
    desc: {
      en: 'The thumbstick is worn smooth. Someone played a lot, and played well.',
      fi: 'Ohjaintikku on kulunut sileäksi. Tällä pelattiin paljon ja hyvin.',
    },
  },
  {
    id: 'pet',
    name: { en: 'Virtual pet', fi: 'Virtuaalilemmikki' },
    value: 1000,
    desc: {
      en: 'An egg-shaped keyring. The little creature on the screen has been waiting to be fed for a very long time.',
      fi: 'Munanmuotoinen avaimenperä. Näytön pikkuolento on odottanut ruokaa hyvin kauan.',
    },
  },
  {
    id: 'usb',
    name: { en: 'USB stick', fi: 'Muistitikku' },
    value: 2200,
    desc: {
      en: 'Eight megabytes. The lanyard says "THESIS – DO NOT LOSE".',
      fi: 'Kahdeksan megatavua. Kaulanauhassa lukee "GRADU – ÄLÄ HUKKAA".',
    },
  },
];

/* painters for photographs, relics and the merchant's portrait */
function drawPhoto(kind, c) {
  const W = 96,
    H = 64;
  c.width = W;
  c.height = H;
  const context = c.getContext('2d');
  const random = mulberry32(kind.length * 97 + 7);
  const sep = v => {
    v = clamp(v, 0, 1);
    return `rgb(${(43 + 193 * v) | 0},${(32 + 188 * v) | 0},${(22 + 160 * v) | 0})`;
  };
  const R = (x, y, w, h, v) => {
    context.fillStyle = sep(v);
    context.fillRect(x, y, w, h);
  };
  const sky = (a, b, h) => {
    for (let y = 0; y < h; y++) R(0, y, W, 1, a + ((b - a) * y) / h);
  };
  if (kind === 'puijo') {
    sky(0.9, 0.7, 40);
    R(0, 40, W, 24, 0.5);
    for (let y = 42; y < 64; y += 3) R((y * 11) % 50, y, 22, 1, 0.66);
    context.fillStyle = sep(0.28);
    context.beginPath();
    context.moveTo(0, 44);
    context.quadraticCurveTo(40, 14, 96, 40);
    context.lineTo(96, 44);
    context.fill();
    for (let i = 0; i < 30; i++) {
      const x = random() * 90,
        y = 26 + random() * 14;
      R(x, y, 3, 5, 0.18);
    }
    R(46, 4, 4, 22, 0.12);
    R(43, 2, 10, 5, 0.1);
    R(44, 3, 8, 1, 0.7);
    R(47, 0, 2, 2, 0.15);
  }
  if (kind === 'steamer') {
    sky(0.88, 0.7, 30);
    R(0, 30, W, 34, 0.5);
    for (let y = 32; y < 64; y += 3) R((y * 13) % 60, y, 24, 1, 0.68);
    R(0, 28, W, 3, 0.3);
    R(18, 36, 58, 8, 0.15);
    R(22, 32, 40, 5, 0.85);
    R(24, 33, 36, 1, 0.4);
    for (let x = 26; x < 58; x += 5) R(x, 34, 2, 2, 0.3);
    R(46, 20, 5, 13, 0.12);
    R(46, 20, 5, 2, 0.6);
    context.fillStyle = sep(0.7);
    for (let i = 0; i < 4; i++) {
      context.beginPath();
      context.arc(50 - i * 5, 14 - i * 3, 3 + i, 0, 7);
      context.fill();
    }
    R(16, 44, 62, 2, 0.3);
  }
  if (kind === 'market') {
    sky(0.85, 0.68, 30);
    R(0, 30, W, 34, 0.55);
    R(30, 6, 36, 26, 0.3);
    R(34, 10, 8, 8, 0.6);
    R(54, 10, 8, 8, 0.6);
    R(44, 0, 8, 8, 0.25);
    context.fillStyle = sep(0.85);
    context.beginPath();
    context.arc(48, 4, 3, 0, 7);
    context.fill();
    for (let i = 0; i < 5; i++) {
      const x = 4 + i * 19;
      R(x, 36, 15, 3, 0.85 - (i % 2) * 0.4);
      R(x + 1, 39, 13, 8, 0.35);
      R(x, 39, 1, 9, 0.2);
      R(x + 14, 39, 1, 9, 0.2);
    }
    for (let i = 0; i < 9; i++) {
      const x = random() * 90;
      R(x, 52 + random() * 6, 2, 6, 0.12);
      R(x, 50 + random() * 6, 2, 2, 0.2);
    }
  }
  if (kind === 'jh') {
    sky(0.4, 0.25, 64);
    context.fillStyle = sep(0.75);
    context.beginPath();
    context.arc(48, 30, 22, 0, 7);
    context.fill();
    sky;
    R(36, 40, 24, 24, 0.25);
    R(40, 22, 16, 16, 0.68);
    R(38, 18, 20, 5, 0.2);
    R(36, 22, 24, 2, 0.15);
    R(42, 28, 4, 4, 0.12);
    R(50, 28, 4, 4, 0.12);
    R(46, 34, 4, 2, 0.4);
    R(44, 44, 10, 7, 0.1);
    R(47, 46, 4, 3, 0.8);
    R(30, 40, 6, 2, 0.55);
    R(26, 42, 8, 14, 0.6);
  }
  if (kind === 'pier') {
    sky(0.9, 0.72, 34);
    context.fillStyle = sep(0.98);
    context.beginPath();
    context.arc(70, 20, 7, 0, 7);
    context.fill();
    for (let x = 0; x < W; x += 6) R(x, (26 + Math.sin(x) * 1.5) | 0, 7, 8, 0.25);
    R(0, 34, W, 30, 0.45);
    for (let y = 36; y < 64; y += 3) R((y * 7) % 40, y, 18, 1, 0.62);
    for (let i = 0; i < 14; i++) R(2 + i * 3, 40 + i, 30 - i * 1.5, 3, 0.2);
    R(40, 52, 30, 3, 0.18);
    for (let x = 42; x < 70; x += 6) R(x, 55, 2, 9, 0.12);
    R(58, 44, 4, 8, 0.08);
    R(64, 45, 4, 7, 0.1);
    R(58, 41, 4, 4, 0.12);
    R(64, 42, 4, 4, 0.12);
  }
  if (kind === 'city') {
    sky(0.85, 0.65, 64);
    for (let i = 0; i < 14; i++) {
      const w = (5 + random() * 8) | 0,
        h = (14 + random() * 36) | 0,
        x = i * 7 + ((random() * 3) | 0);
      R(x, 64 - h, w, h, 0.18 + random() * 0.1);
      for (let y = 64 - h + 3; y < 62; y += 4)
        for (let xx = x + 1; xx < x + w - 1; xx += 3) if (random() < 0.5) R(xx, y, 1, 2, 0.7);
    }
    R(0, 58, W, 6, 0.12);
  }
  if (kind === 'dog') {
    sky(0.8, 0.6, 40);
    R(0, 40, W, 24, 0.35);
    for (let i = 0; i < 60; i++) R(random() * W, 40 + random() * 24, 1, 2, 0.25);
    context.fillStyle = sep(0.15);
    context.beginPath();
    context.ellipse(46, 40, 16, 9, 0, 0, 7);
    context.fill();
    context.beginPath();
    context.arc(64, 30, 8, 0, 7);
    context.fill();
    R(66, 30, 9, 6, 0.15);
    R(58, 20, 4, 7, 0.1);
    R(66, 21, 4, 6, 0.1);
    for (const x of [34, 40, 50, 56]) R(x, 46, 4, 12, 0.13);
    R(28, 32, 3, 8, 0.15);
    R(72, 33, 2, 2, 0.05);
    R(74, 35, 3, 4, 0.55);
    R(66, 27, 2, 2, 0.9);
  }
  if (kind === 'train') {
    sky(0.88, 0.7, 38);
    context.fillStyle = sep(0.75);
    for (let i = 0; i < 5; i++) {
      context.beginPath();
      context.arc(30 - i * 6, 18 - i * 3, 4 + i * 2, 0, 7);
      context.fill();
    }
    R(0, 48, W, 16, 0.4);
    for (let x = 0; x < W; x += 5) R(x, 52, 3, 2, 0.22);
    R(0, 51, W, 1, 0.15);
    R(0, 55, W, 1, 0.15);
    R(20, 30, 30, 18, 0.12);
    R(44, 24, 10, 24, 0.1);
    R(28, 22, 5, 8, 0.08);
    R(54, 34, 40, 14, 0.18);
    for (let x = 56; x < 92; x += 8) R(x, 36, 5, 5, 0.6);
    for (const x of [24, 36, 48, 60, 74, 86]) R(x - 3, 46, 6, 6, 0.05);
  }
  if (kind === 'lighthouse') {
    sky(0.6, 0.85, 44);
    context.fillStyle = sep(0.95);
    context.globalAlpha = 0.4;
    context.beginPath();
    context.moveTo(52, 14);
    context.lineTo(96, 4);
    context.lineTo(96, 22);
    context.fill();
    context.beginPath();
    context.moveTo(44, 14);
    context.lineTo(0, 6);
    context.lineTo(0, 22);
    context.fill();
    context.globalAlpha = 1;
    R(0, 44, W, 20, 0.3);
    for (let y = 46; y < 64; y += 3) R((y * 13) % 60, y, 26, 1, 0.5);
    context.fillStyle = sep(0.12);
    context.beginPath();
    context.moveTo(30, 64);
    context.lineTo(40, 46);
    context.lineTo(62, 48);
    context.lineTo(72, 64);
    context.fill();
    for (let y = 16; y < 48; y++) {
      const w = 6 + (y - 16) * 0.18;
      R(48 - w / 2, y, w, 1, (y >> 2) % 2 ? 0.85 : 0.2);
    }
    R(44, 10, 8, 6, 0.95);
    R(43, 8, 10, 2, 0.1);
  }
  if (kind === 'expedition') {
    sky(0.92, 0.78, 36);
    R(0, 36, W, 28, 0.62);
    for (let i = 0; i < 40; i++) R(random() * W, 36 + random() * 28, 2, 1, 0.5);
    context.fillStyle = sep(0.35);
    context.beginPath();
    context.moveTo(4, 44);
    context.lineTo(16, 26);
    context.lineTo(28, 44);
    context.fill();
    context.beginPath();
    context.moveTo(70, 42);
    context.lineTo(80, 28);
    context.lineTo(92, 42);
    context.fill();
    const fig = (x, hat, v) => {
      R(x, 34, 6, 16, v);
      R(x + 1, 28, 4, 6, 0.55);
      if (hat) {
        R(x - 1, 27, 8, 2, v);
        R(x + 1, 25, 4, 2, v);
      }
      R(x + 1, 50, 1, 8, v);
      R(x + 4, 50, 1, 8, v);
    };
    fig(30, 1, 0.15);
    fig(40, 1, 0.2);
    fig(50, 0, 0.18);
    R(51, 24, 4, 4, 0.2);
    R(60, 34, 7, 16, 0.85);
    R(61, 28, 5, 6, 0.4);
    R(59, 27, 9, 3, 0.7);
    R(58, 29, 2, 7, 0.7);
    R(67, 29, 2, 7, 0.7);
    for (let y = 27; y < 36; y += 2) {
      R(58, y, 2, 1, 0.3);
      R(67, y, 2, 1, 0.3);
    }
    R(61, 50, 1, 8, 0.4);
    R(65, 50, 1, 8, 0.4);
  }
  if (kind === 'pyramid') {
    sky(0.95, 0.7, 46);
    context.fillStyle = sep(1);
    context.beginPath();
    context.arc(22, 30, 6, 0, 7);
    context.fill();
    context.fillStyle = sep(0.55);
    context.beginPath();
    context.moveTo(26, 46);
    context.lineTo(58, 12);
    context.lineTo(90, 46);
    context.fill();
    context.fillStyle = sep(0.35);
    context.beginPath();
    context.moveTo(58, 12);
    context.lineTo(90, 46);
    context.lineTo(66, 46);
    context.fill();
    for (let y = 16; y < 46; y += 4) R(58 - (y - 12) * 0.94, y, (y - 12) * 1.88, 1, 0.42);
    R(0, 46, W, 18, 0.7);
    R(8, 30, 2, 18, 0.15);
    for (let attempt = 0; attempt < 5; attempt++) {
      context.strokeStyle = sep(0.12);
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(9, 30);
      context.quadraticCurveTo(9 + (attempt - 2) * 5, 24, 9 + (attempt - 2) * 8, 32);
      context.stroke();
    }
  }
  if (kind === 'wheel') {
    sky(0.4, 0.65, 64);
    context.strokeStyle = sep(0.12);
    context.lineWidth = 1.5;
    context.beginPath();
    context.arc(48, 28, 20, 0, 7);
    context.stroke();
    for (let attempt = 0; attempt < 12; attempt++) {
      const x = 48 + Math.cos((attempt * Math.PI) / 6) * 20,
        y = 28 + Math.sin((attempt * Math.PI) / 6) * 20;
      context.beginPath();
      context.moveTo(48, 28);
      context.lineTo(x, y);
      context.stroke();
      R(x - 2, y, 4, 4, 0.15);
    }
    context.beginPath();
    context.moveTo(40, 64);
    context.lineTo(48, 28);
    context.lineTo(56, 64);
    context.stroke();
    R(0, 58, W, 6, 0.15);
    for (let x = 0; x < W; x += 5) R(x, 52 + Math.sin(x / 9) * 2, 1, 1, 0.98);
  }
  drawPhotoDeep(kind, context, R, sky, sep, random, W, H);
  const id = context.getImageData(0, 0, W, H);
  for (let i = 0; i < id.data.length; i += 4) {
    const n = (random() - 0.5) * 18;
    const x = (i / 4) % W,
      y = (i / 4 / W) | 0;
    const vg = 1 - Math.pow(Math.hypot((x - W / 2) / W, (y - H / 2) / H) * 1.35, 2) * 0.55;
    id.data[i] = (id.data[i] + n) * vg;
    id.data[i + 1] = (id.data[i + 1] + n) * vg;
    id.data[i + 2] = (id.data[i + 2] + n) * vg;
  }
  context.putImageData(id, 0, 0);
  context.fillStyle = 'rgba(240,225,190,.35)';
  for (let k = 0; k < 3; k++) context.fillRect(random() * W, 0, 1, H * random());
}
function drawRelic(id, c) {
  const n = 24;
  c.width = n;
  c.height = n;
  const context = c.getContext('2d');
  const p = (x, y, w, h, col) => {
    context.fillStyle = col;
    context.fillRect(x, y, w, h);
  };
  if (id === 'cassette') {
    p(3, 6, 18, 13, '#c4c8cc');
    p(3, 6, 18, 1, '#e8ecef');
    p(5, 8, 14, 5, '#2a2d34');
    p(7, 9, 3, 3, '#e8ecef');
    p(14, 9, 3, 3, '#e8ecef');
    p(5, 15, 14, 2, '#8a9098');
    for (let i = 0; i < 4; i++) p(6 + i * 3, 15, 2, 1, '#4a4f58');
    context.strokeStyle = '#2a2a2a';
    context.lineWidth = 1.2;
    context.beginPath();
    context.arc(12, 6, 8, Math.PI, 0);
    context.stroke();
    p(2, 3, 3, 5, '#d24a2e');
    p(19, 3, 3, 5, '#d24a2e');
  }
  if (id === 'landline') {
    p(3, 13, 18, 8, '#c9c2b0');
    p(3, 13, 18, 1, '#e6dfcc');
    for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) p(8 + x * 3, 15 + y * 2, 2, 1, '#5a5550');
    p(2, 8, 20, 4, '#c9c2b0');
    p(2, 7, 4, 3, '#b0a894');
    p(18, 7, 4, 3, '#b0a894');
    context.strokeStyle = '#8a8478';
    context.lineWidth = 1;
    context.beginPath();
    for (let i = 0; i < 5; i++) {
      context.moveTo(3.2, 15 + i * 1.4);
      context.arc(2, 15 + i * 1.4, 1.2, 0, Math.PI * 2);
    }
    context.stroke();
  }
  if (id === 'flip') {
    p(7, 2, 10, 10, '#5a6fa8');
    p(8, 3, 8, 7, '#a8d8c8');
    p(8, 3, 8, 1, '#d0f0e4');
    p(7, 12, 10, 1, '#3a4a78');
    p(7, 13, 10, 9, '#4a5e98');
    for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) p(9 + x * 2.4, 15 + y * 2, 1.6, 1, '#c8d0e0');
    p(10, 5, 4, 1, '#3a5a4a');
  }
  if (id === 'cd') {
    context.fillStyle = '#d8dce4';
    context.beginPath();
    context.arc(12, 12, 10, 0, 7);
    context.fill();
    const gradient = context.createLinearGradient(2, 2, 22, 22);
    gradient.addColorStop(0, 'rgba(255,120,200,.35)');
    gradient.addColorStop(0.5, 'rgba(120,230,255,.35)');
    gradient.addColorStop(1, 'rgba(255,240,120,.35)');
    context.fillStyle = gradient;
    context.beginPath();
    context.arc(12, 12, 10, 0, 7);
    context.fill();
    context.fillStyle = '#14131a';
    context.beginPath();
    context.arc(12, 12, 2, 0, 7);
    context.fill();
    p(6, 7, 9, 1, '#2a2a2a');
    p(7, 9, 6, 1, '#2a2a2a');
  }
  if (id === 'mp3') {
    p(7, 3, 10, 18, '#efeff2');
    p(7, 3, 10, 1, '#fff');
    p(9, 5, 6, 5, '#5a8ac8');
    context.fillStyle = '#c8c8cc';
    context.beginPath();
    context.arc(12, 15, 3.5, 0, 7);
    context.fill();
    context.fillStyle = '#efeff2';
    context.beginPath();
    context.arc(12, 15, 1.5, 0, 7);
    context.fill();
    context.strokeStyle = '#efeff2';
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(12, 21);
    context.quadraticCurveTo(14, 24, 20, 22);
    context.stroke();
  }
  if (id === 'vhs') {
    p(2, 6, 20, 12, '#1d1d22');
    p(2, 6, 20, 1, '#3a3a44');
    p(5, 8, 14, 4, '#efe8dc');
    p(6, 9, 10, 1, '#c0392b');
    p(6, 11, 7, 1, '#5a5550');
    p(5, 14, 4, 3, '#3a3a44');
    p(15, 14, 4, 3, '#3a3a44');
  }
  if (id === 'camera') {
    p(3, 7, 18, 12, '#9aa0a8');
    p(3, 7, 18, 1, '#c8ccd2');
    p(6, 5, 5, 2, '#9aa0a8');
    context.fillStyle = '#2a2d34';
    context.beginPath();
    context.arc(12, 13, 4.5, 0, 7);
    context.fill();
    context.fillStyle = '#4a6a9a';
    context.beginPath();
    context.arc(12, 13, 2.5, 0, 7);
    context.fill();
    p(11, 12, 1, 1, '#cfe0ff');
    p(17, 9, 2, 2, '#e8ecef');
  }
  if (id === 'pad') {
    context.fillStyle = '#3a3a44';
    context.beginPath();
    context.ellipse(7, 14, 5, 6, 0, 0, 7);
    context.fill();
    context.beginPath();
    context.ellipse(17, 14, 5, 6, 0, 0, 7);
    context.fill();
    p(6, 9, 12, 7, '#3a3a44');
    p(5, 12, 4, 1, '#9aa0a8');
    p(6, 11, 1, 3, '#9aa0a8');
    p(16, 11, 2, 2, '#d24a2e');
    p(18, 13, 2, 2, '#3d9fbf');
    p(14, 13, 2, 2, '#f2c84b');
    p(16, 15, 2, 2, '#5ab04a');
    context.fillStyle = '#55555f';
    context.beginPath();
    context.arc(10, 16, 1.6, 0, 7);
    context.fill();
  }
  if (id === 'pet') {
    context.fillStyle = '#e87aa8';
    context.beginPath();
    context.ellipse(12, 13, 8, 9, 0, 0, 7);
    context.fill();
    p(8, 8, 8, 7, '#b8c8a0');
    p(10, 10, 1, 1, '#2a2d24');
    p(13, 10, 1, 1, '#2a2d24');
    p(11, 12, 2, 1, '#2a2d24');
    p(9, 17, 2, 2, '#f3ead6');
    p(12, 18, 2, 2, '#f3ead6');
    p(15, 17, 2, 2, '#f3ead6');
    p(11, 2, 2, 3, '#c9a043');
  }
  if (id === 'usb') {
    p(5, 9, 12, 6, '#3d5fb8');
    p(5, 9, 12, 1, '#5a7ad0');
    p(17, 10, 5, 4, '#c8ccd2');
    p(18, 11, 1, 1, '#3a3a44');
    p(20, 11, 1, 1, '#3a3a44');
    p(7, 11, 6, 2, '#efe8dc');
    context.strokeStyle = '#d24a2e';
    context.lineWidth = 1.4;
    context.beginPath();
    context.moveTo(5, 12);
    context.quadraticCurveTo(-2, 4, 6, 2);
    context.stroke();
  }
}
function drawSabu(c) {
  const context = c.getContext('2d');
  c.width = 32;
  c.height = 32;
  const p = (x, y, w, h, col) => {
    context.fillStyle = col;
    context.fillRect(x, y, w, h);
  };
  p(6, 6, 20, 22, '#d6b04a');
  for (let y = 8; y < 28; y += 3) {
    p(5, y, 6, 2, '#3d5fb8');
    p(21, y, 6, 2, '#3d5fb8');
  }
  p(8, 4, 16, 4, '#d6b04a');
  for (let x = 9; x < 24; x += 3) p(x, 4, 2, 4, '#3d5fb8');
  p(10, 9, 12, 15, '#9c6a3e');
  p(10, 9, 12, 2, '#b07c3a');
  p(11, 13, 4, 2, '#1b120a');
  p(17, 13, 4, 2, '#1b120a');
  p(12, 13, 2, 1, '#f3ead6');
  p(18, 13, 2, 1, '#f3ead6');
  p(10, 14, 2, 1, '#1b120a');
  p(20, 14, 2, 1, '#1b120a');
  p(15, 16, 2, 3, '#7a4f2c');
  p(13, 20, 6, 1, '#5a2a1a');
  p(14, 21, 4, 1, '#f3ead6');
  p(14, 23, 4, 5, '#2a1e16');
  p(8, 27, 16, 5, '#efe8dc');
  p(12, 27, 8, 2, '#d6b04a');
}

/* an alien script: every letter gets its own deterministic glyph, drawn stroke by stroke */
const alienCache = {};
function alienImg(text) {
  if (alienCache[text]) return alienCache[text];
  const words = text.split(' '),
    G = 11,
    LH = 18,
    maxW = 24,
    lines = [[]];
  let w = 0;
  for (const word of words) {
    if (w + word.length > maxW && w > 0) {
      lines.push([]);
      w = 0;
    }
    lines[lines.length - 1].push(word);
    w += word.length + 1;
  }
  const cw = (Math.max(...lines.map(line => line.join(' ').length)) + 1) * G,
    canvas = document.createElement('canvas');
  canvas.width = cw * 2;
  canvas.height = (lines.length * LH + 6) * 2;
  const context = canvas.getContext('2d');
  context.scale(2, 2);
  context.lineCap = 'round';
  context.lineJoin = 'round';
  const H = s => {
    let h = 2166136261;
    for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    return h >>> 0;
  };
  const glyph = (ch, x, y) => {
    let h = H('glyph' + ch);
    const rnd = () => {
      h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
      h ^= h >>> 13;
      return (h >>> 0) / 4294967296;
    };
    const P = [
      [1, 1],
      [5, 1],
      [9, 1],
      [1, 7],
      [5, 7],
      [9, 7],
      [1, 13],
      [5, 13],
      [9, 13],
    ].map(([a, b]) => [x + a * 0.85, y + b * 0.95]);
    context.strokeStyle = '#8ff0c8';
    context.fillStyle = '#8ff0c8';
    context.lineWidth = 1.3;
    const n = 2 + ((rnd() * 3) | 0);
    for (let k = 0; k < n; k++) {
      const a = P[(rnd() * 9) | 0],
        b = P[(rnd() * 9) | 0],
        t = rnd();
      context.beginPath();
      if (t < 0.45) {
        context.moveTo(a[0], a[1]);
        context.lineTo(b[0], b[1]);
      } else if (t < 0.8) {
        context.moveTo(a[0], a[1]);
        context.quadraticCurveTo(x + 5 + (rnd() - 0.5) * 10, y + 7 + (rnd() - 0.5) * 10, b[0], b[1]);
      } else {
        context.arc(a[0], a[1], 1.6 + rnd() * 2, 0, Math.PI * (1 + rnd()));
      }
      context.stroke();
    }
    if (rnd() < 0.5) {
      const d = P[(rnd() * 9) | 0];
      context.beginPath();
      context.arc(d[0], d[1], 1.1, 0, 7);
      context.fill();
    }
  };
  context.shadowColor = 'rgba(120,255,200,.8)';
  context.shadowBlur = 3;
  lines.forEach((line, i) => {
    let x = 4;
    for (const ch of line.join(' ')) {
      if (ch !== ' ') glyph(ch, x, 4 + i * LH);
      x += G;
    }
  });
  return (alienCache[text] = canvas.toDataURL());
}

/* photographs from the deeper layers (some of them are not nice) */
function drawPhotoDeep(kind, g, R, sky, sep, r, W, H) {
  if (kind === 'well') {
    R(0, 0, W, H, 0.55);
    for (let k = 0; k < 9; k++) {
      const rr = 46 - k * 5;
      g.fillStyle = sep(0.55 - k * 0.06);
      g.beginPath();
      g.ellipse(48, 34, rr, rr * 0.7, 0, 0, 7);
      g.fill();
    }
    R(0, 0, W, 4, 0.75);
    g.fillStyle = sep(0.02);
    g.beginPath();
    g.ellipse(48, 36, 6, 4, 0, 0, 7);
    g.fill();
    R(47, 35, 1, 1, 0.9);
    R(49, 35, 1, 1, 0.9);
  }
  if (kind === 'camp5') {
    R(0, 0, W, H, 0.2);
    R(0, 46, W, 18, 0.3);
    g.fillStyle = sep(0.95);
    g.beginPath();
    g.arc(48, 48, 6, 0, 7);
    g.fill();
    for (let i = 0; i < 5; i++) {
      const x = 6 + i * 18;
      g.fillStyle = sep(i === 4 ? 0.08 : 0.55);
      g.beginPath();
      g.moveTo(x, 48);
      g.lineTo(x + 7, 34);
      g.lineTo(x + 14, 48);
      g.fill();
    }
    for (const x of [30, 38, 56, 64]) R(x, 40, 3, 8, 0.12);
    R(83, 36, 2, 2, 0.95);
    R(87, 36, 2, 2, 0.95);
  }
  if (kind === 'stairs') {
    R(0, 0, W, H, 0.08);
    for (let k = 0; k < 14; k++) {
      const w = 60 - k * 4,
        y = 8 + k * 4;
      R(48 - w / 2, y, w, 2, 0.6 - k * 0.04);
      R(48 - w / 2, y + 2, w, 2, 0.3 - k * 0.02);
    }
    g.fillStyle = sep(0);
    g.beginPath();
    g.ellipse(48, 62, 10, 4, 0, 0, 7);
    g.fill();
    R(12, 10, 4, 6, 0.5);
  }
  if (kind === 'bigdoor') {
    sky(0.7, 0.45, 64);
    for (let y = 0; y < H; y += 6) for (let x = ((y / 6) % 2) * 8; x < W; x += 16) R(x, y, 15, 5, 0.62);
    R(30, 10, 36, 54, 0.08);
    R(30, 10, 36, 2, 0.4);
    R(28, 10, 2, 54, 0.4);
    R(66, 10, 2, 54, 0.4);
    for (let k = 0; k < 5; k++) R(36 + k * 6, 22, 2, 8, 0.5);
    R(40, 52, 16, 6, 0.75);
    R(42, 53, 3, 3, 0.6);
    R(50, 54, 4, 2, 0.6);
  }
  if (kind === 'bird') {
    sky(0.6, 0.4, 64);
    R(36, 30, 24, 34, 0.5);
    R(36, 30, 24, 2, 0.7);
    g.fillStyle = sep(0.35);
    g.beginPath();
    g.moveTo(34, 30);
    g.quadraticCurveTo(46, 18, 62, 24);
    g.lineTo(58, 32);
    g.fill();
    R(56, 26, 8, 4, 0.3);
    R(62, 30, 4, 6, 0.3);
    R(58, 26, 2, 2, 0.9);
  }
  if (kind === 'figure') {
    R(0, 0, W, H, 0.5);
    for (let k = 0; k < 8; k++) {
      g.fillStyle = sep(0.5 - k * 0.06);
      g.beginPath();
      g.ellipse(48, 34, 44 - k * 5.5, 30 - k * 3.8, 0, 0, 7);
      g.fill();
    }
    R(47, 30, 2, 7, 0.92);
    R(46, 28, 4, 3, 0.95);
    R(46, 37, 1, 3, 0.9);
    R(49, 37, 1, 3, 0.9);
  }
  if (kind === 'hands') {
    R(0, 0, W, H, 0.45);
    for (let i = 0; i < 70; i++) R(r() * W, r() * H, 2, 1, 0.38);
    const hand = (x, y, s) => {
      g.fillStyle = sep(0.08);
      g.beginPath();
      g.ellipse(x, y, 4 * s, 5 * s, 0, 0, 7);
      g.fill();
      for (let f = 0; f < 5; f++)
        R(x - 4 * s + f * 2 * s, y - 9 * s + (f === 0 || f === 4 ? 3 * s : 0), 1.4 * s, 5 * s, 0.08);
    };
    for (let i = 0; i < 11; i++) hand(8 + r() * 80, 10 + r() * 44, 0.7 + r() * 0.6);
  }
  if (kind === 'smile') {
    sky(0.98, 0.8, 64);
    g.fillStyle = sep(0.62);
    g.beginPath();
    g.ellipse(48, 64, 24, 18, 0, 0, 7);
    g.fill();
    g.fillStyle = sep(0.86);
    g.beginPath();
    g.ellipse(48, 26, 15, 18, 0, 0, 7);
    g.fill();
    R(40, 21, 5, 3, 0.05);
    R(52, 21, 5, 3, 0.05);
    g.strokeStyle = sep(0.05);
    g.lineWidth = 2;
    g.beginPath();
    g.arc(48, 28, 11, 0.25, Math.PI - 0.25);
    g.stroke();
    for (let k = 0; k < 9; k++) R(39 + k * 2, 36 + Math.abs(k - 4) * -0.6, 1, 2, 0.98);
  }
  if (kind === 'eyeswall') {
    R(0, 0, W, H, 0.05);
    for (let i = 0; i < 34; i++) {
      const x = 4 + r() * 86,
        y = 4 + r() * 54,
        s = r() < 0.2 ? 2 : 1;
      R(x, y, 3 * s, 2 * s, 0.95);
      R(x + s, y, s, 2 * s, 0.02);
      R(x + 4 * s + 1, y, 3 * s, 2 * s, 0.95);
      R(x + 5 * s + 1, y, s, 2 * s, 0.02);
    }
  }
  if (kind === 'tentacle') {
    R(0, 0, W, H, 0.12);
    R(0, 40, W, 24, 0.25);
    for (let y = 42; y < 64; y += 3) R((y * 9) % 50, y, 20, 1, 0.35);
    g.strokeStyle = sep(0.04);
    g.lineCap = 'round';
    for (let k = 0; k < 14; k++) {
      g.lineWidth = 7 - k * 0.45;
      g.beginPath();
      const a = k / 14;
      g.moveTo(52 + Math.sin(a * 5) * 10, 44 - a * 36);
      g.lineTo(52 + Math.sin((a + 0.07) * 5) * 10, 44 - (a + 0.07) * 36);
      g.stroke();
    }
    for (let k = 0; k < 6; k++) R(55 + Math.sin(k * 0.9) * 8, 38 - k * 5, 1, 1, 0.7);
  }
}
