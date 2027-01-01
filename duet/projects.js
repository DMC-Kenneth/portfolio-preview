// Image numbers refer to files in images/. Order here sets the browsing sequence.
const projects = [
 {
  id:'maserati',name:'Maserati',title:'GranTurismo',type:'Event visuals',tags:['3D','Animation'],studio:'M&L Advertising',
  roles:'Storyboarding, 3D modelling, visual effects',
  intro:'Red stitching crosses a landscape of dark leather for the Maserati GranTurismo VIP event.',
  story:'I storyboarded the reveal and built the 3D studies for the event screen. The sequence moves from an extreme close-up of the upholstery to sculpted figures and the body of the car.',
  note:'The red material studies isolate each sculpture. The boards below place them back in sequence, alongside the camera cues for the reveal.',
  frames:[72,71,125,124,123,126,127,128,129,130],preview:[72,71,123,125]
 },
 {
  id:'oops',name:'Oops!',title:'A short film in red',type:'Animated short',tags:['Animation','3D','Film'],studio:'Festival of Animation Berlin',
  roles:'Story, composition, editing, scene design, 3D modelling',
  intro:'A record spins in a red room. A change of perspective turns the familiar into something more unsettling.',
  story:'For Oops!, I worked on the narrative, built the room in 3D and edited the sequence. The record, the books and the arm of the player give the viewer a sense of scale as the camera moves.',
  note:'Look at the turntable from above, then from the level of the needle. The overhead views show how the room was laid out around that shift.',
  frames:[152,148,149,150,151,153,154,155,156],preview:[152,151,153,155]
 },
 {
  id:'piaget',name:'Piaget',title:'The Piaget Rose',type:'Brand activation',tags:['Design','3D'],studio:'M&L Advertising',
  roles:'Event design, project management, posters, bespoke coffee cart',
  intro:'A rose, a gold bracelet and a coffee cart for Piaget at the Mandarin Oriental.',
  story:'I worked on the event materials and managed the design of a bespoke coffee cart. Pink cotton candy brought the shape of the Piaget rose into the drinks served at the event.',
  note:'The cart appears first as a bare model, then with its navy umbrella, service counter and gold lettering. The photographs show the printed pieces in use.',
  frames:[158,88,89,102,104,115,116,119,114,122,108],preview:[158,89,115,104]
 },
 {
  id:'zentral',name:'Zentral',title:'After dark in Central',type:'Nightlife',tags:['Film','Design'],studio:'Untitled Design',
  roles:'Videography, editing, poster design',
  intro:'Performers, dancers and the crowd at Zentral, photographed from inside the club.',
  story:'I shot and edited event coverage for Zentral and designed the promotional posters. The stage lighting set the palette for each night, from deep violet to a wash of amber.',
  note:'Wide shots establish the distance between the stage and the dance floor. In the close-ups, the lights become the background for a single gesture.',
  frames:[42,41,44,40,39,43,162,163,164,165],preview:[42,41,39,43]
 },
 {
  id:'amoeba',name:'Amoeba Interiors',title:'A walk through the interior',type:'Interior film',tags:['Film'],studio:'Untitled Design',
  roles:'Videography, editing',
  intro:'Daylight gives way to warm timber and hidden lighting in an interior film for Amoeba.',
  story:'I filmed and edited a walkthrough for the interior design practice. The camera follows the change in light from the living area into the quieter rooms.',
  note:'Doorways and edges of furniture repeat from one shot to the next. Detail shots of the joinery and lighting break up the wider views.',
  frames:[263,255,256,258,259,260,261,262,264,265,266],preview:[263,258,255,261]
 },
 {
  id:'durex',name:'Durex',title:'Let’s Go Chill',type:'Commercial campaign',tags:['Film','Animation','Design'],studio:'M&L Advertising',
  roles:'Commercial shoot, animation support, visual effects, social design',
  intro:'Pink and cyan light connect a television commercial with its social campaign for Durex.',
  story:'I worked on the commercial shoot, animation and visual effects, then adapted the campaign for Facebook and Instagram. The square posts bring product photography, portraits and Chinese lettering into the same frame.',
  note:'The portraits leave room for a second layer of artwork. In the social versions that space carries lettering, the offer and the product pack.',
  frames:[233,27,29,32,79,80,83,85,87],preview:[233,27,32,85],position:'50% 35%'
 },
 {
  id:'jab-m',name:'JAB.M',title:'Dan &amp; S.EX',type:'Music videos',tags:['Film','Animation'],studio:'M9DY',
  roles:'Animation for Dan, videography and editing for S.EX',
  intro:'Two music videos for JAB.M, from the neon arcade of S.EX to the animated chase in Dan.',
  story:'For Dan, my second collaboration with JAB.M, I animated a chase across rolling green hills. As the runner picks up speed, the soft landscape gives way to sharp cuts of black and white.',
  note:'In Dan, the runner’s orange goggles carry through the changes in animation style. In S.EX, the red of a bedroom returns in the glow of the arcade machines.',
  frames:['dan1','dan2','dan3','dan4','dan5',169,166,167,171,172,173,175,177,180,181,184],preview:['dan1',169,'dan5',171,'dan2',181]
 },
 {
  id:'run2gather',name:'Run2gather',title:'On the run',type:'Sports identity',tags:['Design'],studio:'Untitled Studio',
  roles:'Branding, key visuals, booths, certificates, posters, social design, apparel',
  intro:'Race identities that travel from a registration post to a runner’s shirt and finisher certificate.',
  story:'I created key visuals for a series of running events and carried each one across print, apparel and social media. A shirt needs to read on a moving body, while a poster has to hold dates, sponsors and registration details.',
  note:'The graphics change scale across the front and back of the shirt. Compare the print layouts with the station poster and the illustrated event announcements.',
  frames:[236,231,22,237,18,33,15,31,36,75,17,19],preview:[236,237,18,75]
 },
 {
  id:'evolution',name:'Evolution',title:'Vin7ee',type:'Music video',tags:['Film'],studio:'M9DY',
  roles:'Videography, editing',
  intro:'A live performance emerges from shadow in the music video for Vin7ee’s Evolution.',
  story:'I filmed and edited the performances in a low-lit space. The cut alternates between a face, the movement of the musicians and the wider room.',
  note:'These frames follow the changing distance between the camera and the band. The silhouettes hold the room together as the edit moves closer.',
  frames:[189,186,187,188,191,192,193,196],preview:[189,187,191,193]
 },
 {
  id:'wynn',name:'Wynn Palace',title:'A festive stay',type:'Digital banners',tags:['Animation','Design'],studio:'M&L Advertising',
  roles:'Animation, motion design',
  intro:'A seasonal set of animated banners for Wynn Palace, from a full room view to a narrow strip of colour.',
  story:'I designed the motion for the hotel’s web banners. A sequence of floral motifs makes space for the room offer and the final booking message in a very narrow format.',
  note:'Read the vertical frames from left to right to follow the build. The final layouts show the same offer on the hotel website and in static placements.',
  frames:[73,'a8935','a8936','a8937','a8938','a8939','a8940','a8941','a8934',38],preview:[73,38,'a8934']
 },
 {
  id:'ankh',name:'ANKH',title:'機能再生',type:'Brand communications',tags:['Design','Film','Animation'],studio:'ANKH · V&G Group',
  roles:'Branding, graphic design, videography, editing, motion graphics, visual effects',
  intro:'A green and gold identity across Hong Kong station posters, street advertising and social campaigns.',
  story:'My work for ANKH covered video production, motion graphics and print. The deep green background keeps the brand recognisable as the message changes from a wide station placement to a phone screen.',
  note:'Compare the street and station placements with the smaller seasonal posts. The type, product and portrait each have to take a different share of the frame.',
  frames:[28,225,230,25,220,210,211,212,219,222,224],preview:[28,225,230,25]
 },
 {
  id:'barcode',name:'Barcode Footballer',title:'From card to pitch',type:'Game campaign',tags:['Design','Animation','Film'],studio:'nxTomo',
  roles:'Television commercial, game cards, illustration, character retouching',
  intro:'Illustrated footballers step off their game cards and into a television campaign for nxTomo.',
  story:'I worked on the television spot, character art and game cards for Barcode Footballer. The campaign pairs live-action football with the illustrated squad players collect in the game.',
  note:'The sequence moves between the players and the game screen. The final artwork brings the same characters into a single poster for the exhibition.',
  frames:[134,135,136,137,138,139,142,143,131,232,5],preview:[134,136,137,138]
 },
 {
  id:'thisisda',name:'ThisisDA',title:'Illustrated performance',type:'Music visuals',tags:['Animation','Design'],studio:'XL Recordings · 2017',
  roles:'Graphic design, animation',
  intro:'A monochrome performance shifts into hand-drawn colour in a set of visuals for ThisisDA.',
  story:'The live image and the illustration share the same close framing. A flash of colour in the glasses provides a transition to the lettering of the title.',
  note:'A photographic silhouette, an illustrated portrait and a title treatment show the three graphic registers of the piece.',
  frames:['a86','a94','a93'],preview:['a86','a94','a93']
 },
 {
  id:'archive',name:'Further works',title:'From the archive',type:'Selected studies',tags:['Design','Animation'],studio:'Independent and studio work',
  roles:'Illustration, print design, animation, concept development',
  intro:'A collection of posters, drawings and animated scenes from the studio archive.',
  story:'These pieces range from sketchbook perspectives and campaign proposals to finished print and animation. Some of the ideas appeared on a wall or a page. Others only existed for a few frames.',
  note:'Selected work includes print layouts, illustrated environments, character studies and advertising concepts. The archive includes pitches as well as published pieces.',
  frames:['a76','a84','a75','a79','a77','a83','a82','a91','a92','a96','a74','a81','a78','a85','a88',113],preview:['a76','a84','a91','a83']
 }
];
