"""Bundled genus / family / common-name lookup for the soil calculator's "Not on the list?" flow.
Each genus maps to one of the calculator's mix archetypes. This is a by-group estimate, not a per-species recipe."""
import json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CODE = {'A': 'chunky-aroid', 'M': 'airy-moist', 'F': 'fern', 'G': 'gritty', 'T': 'arid-tropical',
        'E': 'everyday', 'W': 'woody', 'O': 'orchid', 'C': 'carnivorous'}
GENERA = {
 # aroids & climbing / epiphytic foliage -> chunky aroid mix
 'A': """Monstera Philodendron Anthurium Alocasia Colocasia Xanthosoma Syngonium Rhaphidophora Epipremnum Scindapsus Amydrium
 Thaumatophyllum Amorphophallus Caladium Homalomena Schismatoglottis Aglaodorum Pothos Pothoidium Stenospermation Rhodospatha
 Heteropsis Anadendrum Cercestis Culcasia Remusatia Zantedeschia Arisaema Typhonium Dracontium Gonatopus Hoya Dischidia Peperomia
 Schlumbergera Rhipsalis Epiphyllum Hatiora Lepismium Disocactus Selenicereus Hylocereus Aeschynanthus Columnea Nematanthus
 Codonanthe Marcgravia Senecio_climbing Tillandsia_x Bromelia Guzmania Vriesea Neoregelia Aechmea Billbergia Cryptanthus
 Nidularium Quesnelia Lomandra_x Cissus Tetrastigma Piper Begonia_rex Pseudorhipsalis Kalanchoe_epi""",
 # thin-leaved tropicals that sulk when dry -> airy moisture mix
 'M': """Calathea Goeppertia Maranta Ctenanthe Stromanthe Fittonia Hypoestes Pilea Soleirolia Selaginella Begonia Saintpaulia Streptocarpus
 Episcia Sinningia Gloxinia Kohleria Achimenes Alsobia Chirita Primulina Petrocosmea Coleus Plectranthus Solenostemon Tradescantia
 Callisia Gibasis Cyanotis Pellionia Peperomia_x Oxalis Tolmiea Strobilanthes Iresine Pilea_x Aphelandra Justicia Pachystachys
 Ruellia Hemigraphis Dichorisandra Geogenanthus Spathiphyllum_x Impatiens Exacum Torenia Cuphea Fuchsia Hydrangea Gardenia Clivia_x
 Alpinia Curcuma Zingiber Costus Hedychium Kaempferia Musa Ensete Heliconia Ludisia_x Elettaria Calliandra_x Acalypha Codiaeum
 Pseuderanthemum Sanchezia Cordyline_x Polyscias_x Mimosa Nepenthes_x Coffea Ardisia Medinilla Ixora Allamanda Mandevilla Dipladenia""",
 # ferns & fern-likes -> fine moist fern mix
 'F': """Nephrolepis Adiantum Asplenium Pteris Davallia Humata Polypodium Phlebodium Platycerium Microsorum Lecanopteris Blechnum
 Cyrtomium Pellaea Dryopteris Athyrium Polystichum Cibotium Dicksonia Cyathea Microlepia Lygodium Didymochlaena Arachniodes
 Doryopteris Hemionitis Pyrrosia Lemmaphyllum Drynaria Aglaomorpha Osmunda Matteuccia Onoclea Woodwardia Rumohra Psilotum
 Asparagus Equisetum Lycopodium Huperzia Phlegmariurus""",
 # succulents & cacti -> gritty mix
 'G': """Echeveria Haworthia Haworthiopsis Tulista Gasteria Aloe Aloiampelos Aristaloe Gonialoe Astroloba Crassula Sedum Sempervivum
 Graptopetalum Graptoveria Pachyphytum Pachyveria Kalanchoe Cotyledon Tylecodon Adromischus Aeonium Dudleya Orostachys Rosularia
 Jovibarba Lithops Conophytum Pleiospilos Faucaria Fenestraria Frithia Titanopsis Argyroderma Glottiphyllum Delosperma Lampranthus
 Aptenia Trichodiadema Dinteranthus Curio Kleinia Othonna Euphorbia Pedilanthus Monadenium Stapelia Huernia Orbea Hoodia
 Pachypodium Adenium Portulacaria Portulaca Anacampseros Avonia Ceraria Agave Manfreda Mangave Yucca_x Hechtia Dyckia
 Puya Echinocactus Ferocactus Mammillaria Opuntia Cylindropuntia Tephrocactus Echinopsis Trichocereus Gymnocalycium Astrophytum
 Rebutia Lobivia Sulcorebutia Parodia Notocactus Cereus Pilosocereus Cleistocactus Espostoa Oreocereus Echinocereus Stenocereus
 Carnegiea Pachycereus Myrtillocactus Cephalocereus Coryphantha Escobaria Thelocactus Ariocarpus Lophophora Turbinicarpus
 Stenocactus Echinofossulocactus Melocactus Discocactus Copiapoa Eriosyce Neoporteria Frailea Leuchtenbergia Obregonia Pereskia
 Pereskiopsis Austrocylindropuntia Matucana Oroya Uebelmannia Strombocactus Aztekium Geohintonia Dorstenia Fockea Ibervillea
 Cyphostemma Bulbine Bowiea Albuca Ledebouria Ornithogalum_x Dioscorea_x Sinocrassula Monanthes Greenovia Lenophyllum Villadia
 Thompsonella Tacitus Graptosedum Sedeveria Cremnosedum Senecio Ruschia Oscularia Mesembryanthemum Cheiridopsis Bijlia
 Gibbaeum Lapidaria Nananthus Rabiea Stomatium Vanzijlia Cephalophyllum Drosanthemum Carpobrotus Ceropegia Brachystelma
 Pseudolithos Larryleachia Tavaresia Duvalia Echidnopsis Caralluma Edithcolea Whitesloanea Calibanus Dasylirion Nolina_x""",
 # drought-tough leafy plants that rot in dense mixes -> fast-draining tropical
 'T': """Sansevieria Dracaena Zamioculcas Beaucarnea Nolina Yucca Cordyline Furcraea Beschorneria Aspidistra Ophiopogon Liriope
 Haemanthus Clivia Hippeastrum Eucharis Scadoxus Crinum Agapanthus Asparagus_x Ledebouria_x Ornithogalum Drimia Eucomis
 Zephyranthes Chlorophytum_x Cycas Zamia Encephalartos Dioon Ceratozamia Stangeria Macrozamia Bowenia Lepidozamia
 Ponytail Pandanus Dasylirion_x Bismarckia Brahea Washingtonia Chamaerops Livistona_x Senecio_x Pelargonium Geranium_x Rosmarinus
 Lavandula Salvia Thymus Origanum Olea Plumeria Bougainvillea Nerium Ruscus Danae Callisia_x Bulbophyllum_x Bergenia_x""",
 # easy, forgiving foliage -> everyday mix
 'E': """Aglaonema Dieffenbachia Spathiphyllum Chlorophytum Pilea_peperomioides Tradescantia_x Cyperus Acorus Chamaedorea Dypsis
 Howea Rhapis Livistona Phoenix Ravenea Caryota Licuala Areca Archontophoenix Rhopalostylis Syagrus Chamaedorea_x Ctenanthe_x
 Oxalis_x Peperomia_xx Hedera Fatsia Fatshedera Philodendron_x Gynura Pellaea_x Hypoestes_x Plectranthus_x Mentha Ocimum Petroselinum
 Coriandrum Allium Capsicum Solanum Lycopersicon Fragaria Viola Primula Cyclamen Kalanchoe_x Chrysanthemum Gerbera Anthurium_x
 Cordyline_xx Pericallis Senecio_xx Calceolaria Jasminum Stephanotis Passiflora Thunbergia Ipomoea Hibiscus Abutilon Brugmansia
 Lantana Pentas Gerbera_x Petunia Calibrachoa Pelargonium_x Tagetes Zinnia Cosmos Helianthus Dahlia Canna Alstroemeria Tulipa
 Narcissus Hyacinthus Crocus Lilium Iris Hosta Heuchera Astilbe Saxifraga Lamium Ajuga Vinca Ficus_pumila Muehlenbeckia
 Polygonum Rhoeo Zebrina Setcreasea Chlorophytum_xx Asparagus_xx Pogostemon Lysimachia Glechoma Dichondra""",
 # trees, shrubs and woody structure -> woody mix
 'W': """Ficus Pachira Schefflera Heptapleurum Strelitzia Polyscias Radermachera Dracaena_x Ravenala Crassula_x Citrus Fortunella
 Murraya Olea_x Laurus Myrtus Eugenia Syzygium Psidium Persea Mangifera Carica Coffea_x Camellia Rhododendron Azalea Gardenia_x
 Podocarpus Araucaria Cupressus Juniperus Chamaecyparis Thuja Taxus Pinus Picea Cryptomeria Metasequoia Sequoia Ginkgo Acer
 Ulmus Zelkova Carpinus Fagus Quercus Betula Malus Prunus Pyrus Cotoneaster Pyracantha Serissa Carmona Ehretia Portulacaria_x
 Buxus Ilex Ligustrum Osmanthus Nandina Euonymus Pittosporum Elaeagnus Punica Ficus_x Bucida Bursera Adansonia Ceiba Delonix
 Jacaranda Brachychiton Alberta Tamarindus Bauhinia Erythrina Sophora Wisteria Calliandra Leucaena Acacia Albizia Callistemon
 Melaleuca Leptospermum Eucalyptus Grevillea Banksia Protea Leucadendron Dodonaea Duranta Brunfelsia Tibouchina Clerodendrum
 Strobilanthes_x Euphorbia_milii_x Codiaeum_x Breynia Ardisia_x Ixora_x Chrysalidocarpus Alocasia_x Musa_x Strelitzia_x
 Philodendron_tree Meryta Cussonia Dizygotheca Aralia Tetrapanax Sparrmannia Abutilon_x Hibiscus_x""",
 # orchids -> orchid bark
 'O': """Phalaenopsis Dendrobium Cattleya Oncidium Odontoglossum Miltonia Miltoniopsis Brassia Cymbidium Paphiopedilum Phragmipedium
 Vanda Ascocentrum Neofinetia Vandachostylis Rhynchostylis Aerides Angraecum Aerangis Bulbophyllum Masdevallia Dracula Pleurothallis
 Stelis Restrepia Lepanthes Epidendrum Encyclia Prosthechea Laelia Rhyncholaelia Brassavola Sophronitis Guarianthe Zygopetalum
 Maxillaria Lycaste Coelogyne Pleione Dendrochilum Ludisia Macodes Anoectochilus Goodyera Vanilla Sobralia Stanhopea Gongora
 Catasetum Cycnoches Mormodes Tolumnia Psychopsis Gomesa Cyrtochilum Ionopsis Comparettia Trichocentrum Sarcochilus Ornithocephalus
 Bletilla Calanthe Phaius Spathoglottis Habenaria Disa Cypripedium Ponerorchis Schomburgkia Barkeria Leptotes Isabelia Mediocalcar""",
 # carnivorous -> peat & perlite, no fertilizer
 'C': """Dionaea Drosera Sarracenia Nepenthes Pinguicula Utricularia Genlisea Cephalotus Darlingtonia Heliamphora Byblis Roridula
 Drosophyllum Aldrovanda Triphyophyllum""",
}
FAMILIES = {
 'Araceae': 'A', 'Bromeliaceae': 'A', 'Gesneriaceae': 'M', 'Marantaceae': 'M', 'Acanthaceae': 'M', 'Urticaceae': 'M',
 'Begoniaceae': 'M', 'Commelinaceae': 'M', 'Zingiberaceae': 'M', 'Costaceae': 'M', 'Musaceae': 'W', 'Heliconiaceae': 'M',
 'Lamiaceae': 'E', 'Piperaceae': 'A', 'Polypodiaceae': 'F', 'Pteridaceae': 'F', 'Aspleniaceae': 'F', 'Nephrolepidaceae': 'F',
 'Lomariopsidaceae': 'F', 'Davalliaceae': 'F', 'Dryopteridaceae': 'F', 'Blechnaceae': 'F', 'Athyriaceae': 'F',
 'Cyatheaceae': 'F', 'Dicksoniaceae': 'F', 'Osmundaceae': 'F', 'Selaginellaceae': 'M', 'Lycopodiaceae': 'F', 'Dennstaedtiaceae': 'F',
 'Thelypteridaceae': 'F', 'Woodsiaceae': 'F', 'Lygodiaceae': 'F', 'Psilotaceae': 'F', 'Equisetaceae': 'F',
 'Cactaceae': 'G', 'Crassulaceae': 'G', 'Aizoaceae': 'G', 'Asphodelaceae': 'G', 'Euphorbiaceae': 'G', 'Didiereaceae': 'G',
 'Portulacaceae': 'G', 'Anacampserotaceae': 'G', 'Talinaceae': 'G', 'Apocynaceae': 'G', 'Asparagaceae': 'T',
 'Amaryllidaceae': 'T', 'Cycadaceae': 'T', 'Zamiaceae': 'T', 'Arecaceae': 'E', 'Pandanaceae': 'T', 'Geraniaceae': 'T',
 'Orchidaceae': 'O', 'Droseraceae': 'C', 'Sarraceniaceae': 'C', 'Nepenthaceae': 'C', 'Lentibulariaceae': 'C',
 'Cephalotaceae': 'C', 'Byblidaceae': 'C', 'Roridulaceae': 'C', 'Drosophyllaceae': 'C',
 'Moraceae': 'W', 'Araliaceae': 'W', 'Malvaceae': 'W', 'Strelitziaceae': 'W', 'Rutaceae': 'W', 'Myrtaceae': 'W',
 'Lauraceae': 'W', 'Oleaceae': 'W', 'Ericaceae': 'W', 'Rubiaceae': 'W', 'Fabaceae': 'W', 'Rosaceae': 'W', 'Pinaceae': 'W',
 'Cupressaceae': 'W', 'Araucariaceae': 'W', 'Podocarpaceae': 'W', 'Sapindaceae': 'W', 'Fagaceae': 'W', 'Betulaceae': 'W',
 'Ulmaceae': 'W', 'Proteaceae': 'W', 'Bignoniaceae': 'W', 'Melastomataceae': 'M', 'Theaceae': 'W', 'Buxaceae': 'W',
 'Aquifoliaceae': 'W', 'Pittosporaceae': 'W', 'Primulaceae': 'E', 'Asteraceae': 'E', 'Solanaceae': 'E', 'Poaceae': 'E',
 'Cyperaceae': 'E', 'Oxalidaceae': 'E', 'Vitaceae': 'A', 'Passifloraceae': 'E', 'Convolvulaceae': 'E', 'Liliaceae': 'E',
 'Iridaceae': 'E', 'Violaceae': 'E', 'Apiaceae': 'E', 'Brassicaceae': 'E', 'Amaranthaceae': 'E', 'Plantaginaceae': 'E',
 'Saxifragaceae': 'E', 'Hydrangeaceae': 'M', 'Balsaminaceae': 'M', 'Begonia': 'M', 'Polygonaceae': 'E', 'Nyctaginaceae': 'T',
 'Lythraceae': 'W', 'Verbenaceae': 'E', 'Onagraceae': 'M', 'Cannaceae': 'E', 'Acoraceae': 'E', 'Hypoxidaceae': 'T',
 'Dioscoreaceae': 'G', 'Burseraceae': 'G', 'Moringaceae': 'G', 'Fouquieriaceae': 'G', 'Welwitschiaceae': 'G',
}
COMMON = {
 'string of pearls': 'Curio rowleyanus', 'string of bananas': 'Curio radicans', 'string of dolphins': 'Curio peregrinus',
 'string of hearts': 'Ceropegia woodii', 'string of turtles': 'Peperomia prostrata', 'chain of hearts': 'Ceropegia woodii',
 'jade plant': 'Crassula ovata', 'money plant': 'Epipremnum aureum', 'devils ivy': 'Epipremnum aureum', 'golden pothos': 'Epipremnum aureum',
 'pothos': 'Epipremnum aureum', 'snake plant': 'Dracaena trifasciata', 'mother in laws tongue': 'Dracaena trifasciata',
 'zz plant': 'Zamioculcas zamiifolia', 'peace lily': 'Spathiphyllum wallisii', 'spider plant': 'Chlorophytum comosum',
 'chinese evergreen': 'Aglaonema', 'dumb cane': 'Dieffenbachia', 'chinese money plant': 'Pilea peperomioides',
 'friendship plant': 'Pilea involucrata', 'aluminum plant': 'Pilea cadierei', 'baby tears': 'Soleirolia soleirolii',
 'prayer plant': 'Maranta leuconeura', 'rattlesnake plant': 'Goeppertia lancifolia', 'peacock plant': 'Goeppertia makoyana',
 'nerve plant': 'Fittonia albivenis', 'polka dot plant': 'Hypoestes phyllostachya', 'wandering jew': 'Tradescantia zebrina',
 'inch plant': 'Tradescantia zebrina', 'wandering dude': 'Tradescantia zebrina', 'purple heart': 'Tradescantia pallida',
 'boat lily': 'Tradescantia spathacea', 'oyster plant': 'Tradescantia spathacea', 'african violet': 'Saintpaulia ionantha',
 'goldfish plant': 'Nematanthus', 'lipstick plant': 'Aeschynanthus radicans', 'cape primrose': 'Streptocarpus',
 'coleus': 'Coleus scutellarioides', 'swedish ivy': 'Plectranthus verticillatus', 'croton': 'Codiaeum variegatum',
 'boston fern': 'Nephrolepis exaltata', 'maidenhair fern': 'Adiantum raddianum', 'birds nest fern': "Asplenium nidus",
 'staghorn fern': 'Platycerium bifurcatum', 'rabbits foot fern': 'Davallia fejeensis', 'blue star fern': 'Phlebodium aureum',
 'kangaroo fern': 'Microsorum diversifolium', 'button fern': 'Pellaea rotundifolia', 'crocodile fern': 'Microsorum musifolium',
 'asparagus fern': 'Asparagus setaceus', 'foxtail fern': 'Asparagus densiflorus', 'holly fern': 'Cyrtomium falcatum',
 'aloe': 'Aloe vera', 'zebra plant': 'Haworthiopsis attenuata', 'zebra cactus': 'Haworthiopsis attenuata',
 'burros tail': 'Sedum morganianum', 'donkey tail': 'Sedum morganianum', 'hens and chicks': 'Sempervivum tectorum',
 'living stones': 'Lithops', 'panda plant': 'Kalanchoe tomentosa', 'flaming katy': 'Kalanchoe blossfeldiana',
 'mother of thousands': 'Kalanchoe daigremontiana', 'paddle plant': 'Kalanchoe luciae', 'ghost plant': 'Graptopetalum paraguayense',
 'pencil cactus': 'Euphorbia tirucalli', 'crown of thorns': 'Euphorbia milii', 'firesticks': 'Euphorbia tirucalli',
 'elephant bush': 'Portulacaria afra', 'desert rose': 'Adenium obesum', 'bunny ears cactus': 'Opuntia microdasys',
 'golden barrel cactus': 'Echinocactus grusonii', 'christmas cactus': 'Schlumbergera', 'thanksgiving cactus': 'Schlumbergera truncata',
 'easter cactus': 'Hatiora gaertneri', 'orchid cactus': 'Epiphyllum', 'dragon fruit': 'Selenicereus undatus', 'mistletoe cactus': 'Rhipsalis baccifera',
 'moon cactus': 'Gymnocalycium mihanovichii', 'fairy castle cactus': 'Acanthocereus tetragonus', 'old man cactus': 'Cephalocereus senilis',
 'bishops cap': 'Astrophytum myriostigma', 'agave': 'Agave', 'century plant': 'Agave americana', 'ponytail palm': 'Beaucarnea recurvata',
 'dragon tree': 'Dracaena marginata', 'corn plant': 'Dracaena fragrans', 'lucky bamboo': 'Dracaena sanderiana',
 'cast iron plant': 'Aspidistra elatior', 'sago palm': 'Cycas revoluta', 'ti plant': 'Cordyline fruticosa', 'yucca': 'Yucca',
 'amaryllis': 'Hippeastrum', 'geranium': 'Pelargonium', 'rosemary': 'Salvia rosmarinus', 'lavender': 'Lavandula',
 'fiddle leaf fig': 'Ficus lyrata', 'rubber plant': 'Ficus elastica', 'rubber tree': 'Ficus elastica', 'weeping fig': 'Ficus benjamina',
 'creeping fig': 'Ficus pumila', 'money tree': 'Pachira aquatica', 'umbrella plant': 'Schefflera arboricola', 'umbrella tree': 'Schefflera actinophylla',
 'bird of paradise': 'Strelitzia reginae', 'norfolk island pine': 'Araucaria heterophylla', 'olive tree': 'Olea europaea',
 'lemon tree': 'Citrus limon', 'meyer lemon': 'Citrus × meyeri', 'lime tree': 'Citrus aurantiifolia', 'calamondin': 'Citrus × microcarpa',
 'coffee plant': 'Coffea arabica', 'avocado': 'Persea americana', 'ming aralia': 'Polyscias fruticosa', 'false aralia': 'Plerandra elegantissima',
 'jade tree': 'Crassula ovata', 'bonsai': 'Ficus retusa', 'gardenia': 'Gardenia jasminoides', 'azalea': 'Rhododendron',
 'hibiscus': 'Hibiscus rosa-sinensis', 'banana plant': 'Musa', 'parlor palm': 'Chamaedorea elegans', 'areca palm': 'Dypsis lutescens',
 'kentia palm': 'Howea forsteriana', 'majesty palm': 'Ravenea rivularis', 'lady palm': 'Rhapis excelsa', 'fishtail palm': 'Caryota mitis',
 'cat palm': 'Chamaedorea cataractarum', 'english ivy': 'Hedera helix', 'arrowhead plant': 'Syngonium podophyllum',
 'heartleaf philodendron': 'Philodendron hederaceum', 'swiss cheese plant': 'Monstera deliciosa', 'mini monstera': 'Rhaphidophora tetrasperma',
 'satin pothos': 'Scindapsus pictus', 'elephant ear': 'Alocasia', 'elephant ears': 'Colocasia esculenta', 'taro': 'Colocasia esculenta',
 'caladium': 'Caladium bicolor', 'flamingo flower': 'Anthurium andraeanum', 'laceleaf': 'Anthurium andraeanum', 'calla lily': 'Zantedeschia',
 'wax plant': 'Hoya carnosa', 'sweetheart plant': 'Hoya kerrii', 'radiator plant': 'Peperomia', 'baby rubber plant': 'Peperomia obtusifolia',
 'watermelon peperomia': 'Peperomia argyreia', 'air plant': 'Tillandsia', 'urn plant': 'Aechmea fasciata', 'pineapple': 'Ananas comosus',
 'grape ivy': 'Cissus alata', 'rex begonia': 'Begonia rex', 'angel wing begonia': 'Begonia coccinea', 'polka dot begonia': 'Begonia maculata',
 'venus flytrap': 'Dionaea muscipula', 'sundew': 'Drosera', 'pitcher plant': 'Sarracenia', 'tropical pitcher plant': 'Nepenthes',
 'monkey cup': 'Nepenthes', 'butterwort': 'Pinguicula', 'bladderwort': 'Utricularia', 'cobra lily': 'Darlingtonia californica',
 'moth orchid': 'Phalaenopsis', 'jewel orchid': 'Ludisia discolor', 'vanilla': 'Vanilla planifolia', 'dancing lady orchid': 'Oncidium',
 'slipper orchid': 'Paphiopedilum', 'boat orchid': 'Cymbidium', 'corsage orchid': 'Cattleya', 'spider orchid': 'Brassia',
 'basil': 'Ocimum basilicum', 'mint': 'Mentha', 'parsley': 'Petroselinum crispum', 'chili pepper': 'Capsicum annuum',
 'tomato': 'Solanum lycopersicum', 'strawberry': 'Fragaria × ananassa', 'shamrock': 'Oxalis triangularis', 'purple shamrock': 'Oxalis triangularis',
 'jasmine': 'Jasminum polyanthum', 'stephanotis': 'Stephanotis floribunda', 'mandevilla': 'Mandevilla', 'bougainvillea': 'Bougainvillea',
 'plumeria': 'Plumeria rubra', 'frangipani': 'Plumeria rubra', 'oleander': 'Nerium oleander', 'clivia': 'Clivia miniata',
 'cyclamen': 'Cyclamen persicum', 'poinsettia': 'Euphorbia pulcherrima', 'sensitive plant': 'Mimosa pudica', 'umbrella papyrus': 'Cyperus alternifolius',
 'ginger': 'Zingiber officinale', 'turmeric': 'Curcuma longa', 'medinilla': 'Medinilla magnifica', 'hawaiian ti': 'Cordyline fruticosa',
 'string of nickels': 'Dischidia nummularia', 'ant plant': 'Myrmecodia', 'velvet plant': 'Gynura aurantiaca', 'blood leaf': 'Iresine herbstii',
 'persian shield': 'Strobilanthes dyerianus', 'shrimp plant': 'Justicia brandegeeana', 'zebra haworthia': 'Haworthiopsis attenuata',
 'pink princess': 'Philodendron erubescens', 'philodendron birkin': 'Philodendron', 'alocasia polly': 'Alocasia × amazonica',
}
# per-species overrides where the genus default is misleading
SPECIES = {'Pilea peperomioides': 'E', 'Ficus pumila': 'E', 'Euphorbia pulcherrima': 'W', 'Euphorbia milii': 'G',
           'Asparagus densiflorus': 'T', 'Senecio rowleyanus': 'G', 'Peperomia prostrata': 'A', 'Begonia rex': 'M',
           'Myrmecodia': 'O', 'Mimosa pudica': 'M', 'Philodendron hederaceum': 'E'}

NOTES = {
 'tillandsia': "Air plants don't need soil at all. Mount them or set them in a bowl and soak them weekly. If you really want to pot one, use straight orchid bark.",
 'dionaea': 'Use rain, distilled or RO water only. Tap water minerals build up and kill carnivorous plants. Never fertilize the soil.',
 'nepenthes': 'Nepenthes like it airier than other carnivores, so add some orchid bark or long-fiber sphagnum. Use mineral-free water.',
 'phalaenopsis': 'Use a clear pot with side holes so you can watch the roots go green to silver.',
 'lithops': 'Lithops want even grittier soil (about 70% mineral) and almost no water while they split in winter.',
 'citrus': 'Citrus are heavy feeders and hate wet feet, so use a pot with a big drainage hole and feed in spring and summer.',
}

def clean(word):
    return word.split('_')[0]

genera = {}
for code, blob in GENERA.items():
    for w in blob.split():
        if '_' in w: continue  # duplicates/notes kept out of the table
        genera.setdefault(w.lower(), CODE[code])
genera['tillandsia'] = CODE['O']; genera['myrmecodia'] = CODE['O']; genera['plerandra'] = CODE['W']; genera['ananas'] = CODE['A']; genera['acanthocereus'] = CODE['G']
out = {
 'genera': genera,
 'families': {k.lower(): CODE[v] for k, v in FAMILIES.items()},
 'species': {k.lower(): CODE[v] for k, v in SPECIES.items()},
 'common': COMMON,
 'notes': NOTES,
}
if __name__ == '__main__':
    json.dump(out, open(os.path.join(ROOT, 'site', 'soil', 'lookup.json'), 'w'), separators=(',', ':'), ensure_ascii=False)
    from collections import Counter
    print(len(out['genera']), 'genera', len(out['families']), 'families', len(COMMON), 'common names', Counter(genera.values()))
    missing = [v for v in COMMON.values() if v.split()[0].lower() not in genera]
    print('common names whose genus is not in the table:', missing)
