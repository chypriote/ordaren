// The names that most people give, in their old form. The most common ones come first.
// sounds.mjs wears each name down to the form of its region and its time.
const list = (text) => text.trim().split(/\s+/);

export const BIG_NAMES = {
  tranelle: {
    women: list(`
      Alisandra Belisa Orella Miravella Nerisse Ambra Emeralda Vidorina Benedora Amarante Lavinella Rosmina
      Teodessa Corisande Almira Otavena Isadore Pelagora Fiordesa Zanobia Danaella Ilariona Vesperina Gemisa`),
    men: list(`
      Severo Ulivero Galbren Amadoro Tibalto Salvestro Aldovane Bartolano Evaristo Marcovino Lazzano Orsante
      Nicodoro Alvisio Morosino Tancredo Pellegro Domenego Leandrio Enrigo Fantino Zaccaro Oderisi Gaspare`),
  },
  varagne: {
    women: list(`
      Melisenda Belisa Baldovina Vidorina Genoveva Orella Isabetta Valdemara Almira Griselda Ambra Albereta
      Dolfina Rosmina Solenara Clementa Marsilia Perenella Teodolina Aldegonda Lorenza Odelina Falmira Berenga`),
    men: list(`
      Estevaro Baldassero Severo Ademaro Aldovane Tebaldo Bertolano Galbren Falcomaro Guiscardo Orsante Amedaro
      Rinaldo Marcovino Everardo Lodovigo Tibalto Ottomaro Emberto Landolfo Gerolamo Oliverano Savarino Malcoro`),
  },
  neresol: {
    women: list(`
      Caterisa Serafina Orella Costanza Belisa Petrosa Teresola Ottavia Ambra Pasquina Simonetta Vidorina
      Lucrisa Tomasina Almira Artemisa Cassandra Rosmina Paolina Santella Ersilia Clarissa Tecla Nunzietta`),
    men: list(`
      Costantino Salvatoro Severo Silvestro Tommasso Aldovane Prospero Tibalto Pancrazio Saverino Galbren Cosimo
      Teofilo Ettore Marcovino Carmosino Pasquale Sabatino Orsante Rocastro Cataldo Tarsilio Ippolito Crisanto`),
  },
  // Many of these came with the soldiers and diggers of Varagne, and with the carriers from Neresol.
  medrenne: {
    women: list(`
      Matelda Isabetta Belisa Brunessa Melisenda Vidorina Costanza Ermelina Orella Griselda Gisalta Genoveva
      Ambra Rosalipa Santella Perenella Almira Otilia Marsilia Rosmina Ersilia Albereta Odelina Tecla`),
    men: list(`
      Estevaro Corado Severo Baldassero Tommasso Ermanaro Galbren Tebaldo Aripaldo Lotario Aldovane Bertolano
      Prospero Ratiso Marcovino Rinaldo Brandolo Tibalto Ademaro Cataldo Landolfo Orsante Vitigeso Crisanto`),
  },
  olmiri: {
    anyone: list(`
      Nolemi Liorame Ovanui Ambarui Selindo Vilamo Belunai Esolin Mirelou Avendoi Sonilva Dalomi
      Lembaro Orimba Nuveli Tilomui Idalu Velonei Marundei Asemo Leviandi Ferimoi Olveni Semavei
      Dumelin Emaroi Bolumi Silanda Nilevai Ivelun Oriende Vandelui Elorui Sovembi Arimeu Lundavi
      Morelui Zelimo Udeloi Navemi Bimosei Renuvai Galimbo Anduvi Lomenai Tambelo Omundei Pelomai`),
  },
  sorenai: {
    anyone: list(`
      Yasumire Nozomira Minaro Soramei Seorine Nagare Teonobu Arisune Meilano Jianore Yorinase Amanoe
      Shizunari Eunjira Tsurine Isanomi Bominare Linaomi Osamune Raemiso Chiyomari Danbiye Azumiro Seirobe
      Jisuneo Tamayori Yeosuni Mitsurane Goraebi Uzumari Ganseori Shinobue Jeomira Noriban Miyasore Zhemio
      Mizutae Baeronu Toshimei Enasuri Ryonae Fumiyose Shirove Nabiren Suyarin Yuralin Onjiran Michiyora`),
  },
};
