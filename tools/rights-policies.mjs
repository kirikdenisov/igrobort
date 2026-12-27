// Links are starting points for review, not blanket permission for third-party screenshots.
export const policies=[
 {publisher:'SCS Software',match:/^(American Truck Simulator|Euro Truck Simulator 2)/i,url:'https://www.scssoft.com/press',scope:'Press materials: check the terms of each asset; screenshots from mods and third parties require their own provenance.'},
 {publisher:'Rockstar Games',match:/^(Grand Theft Auto|Red Dead)/i,url:'https://support.rockstargames.com/articles/7bNaeoMFTV0iUDGhStTXvz/policy-on-posting-copyrighted-rockstar-games-material',scope:'Non-commercial fan-use policy has exclusions; it does not automatically clear this website or third-party screenshots.'},
 {publisher:'Ubisoft',match:/^(Assassin[’\x27]s Creed|Watch Dogs|Far Cry|The Division)/i,url:'https://www.ubisoft.com/en-au/help/article/posting-copyrighted-ubisoft-material/000062649',scope:'Check the applicable content policy and rights for static screenshots; video/streaming rules are not equivalent to a photo license.'}
]
export const publisherPolicy=game=>policies.find(p=>p.match.test(game))
