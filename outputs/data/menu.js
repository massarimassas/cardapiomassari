window.MASSARI_MENU = {
  sizes: {
    brotinho: "Brotinho 18 cm",
    familia: "Família 35 cm"
  },
  additions: [
    { id: "catupiry", name: "Catupiry", price: 4 },
    { id: "bacon-extra", name: "Bacon", price: 5 },
    { id: "cheddar", name: "Cheddar", price: 4 },
    { id: "azeitona", name: "Azeitona", price: 2 }
  ],
  products: [
    {
      id: "portuguesa",
      category: "pizzas",
      active: true,
      name: "Portuguesa",
      description: "Molho de tomate, mussarela derretida, presunto, ovos, cebola e azeitonas, finalizada com orégano.",
      image: "assets/massari/portuguesa.jpg",
      prices: { brotinho: 11.99, familia: 34.99 },
      allowAdditions: true
    },
    {
      id: "marguerita",
      category: "pizzas",
      active: true,
      name: "Marguerita",
      description: "Molho de tomate, queijo mussarela, tomate fatiado e manjericão.",
      image: "assets/massari/marguerita.png",
      prices: { brotinho: 11.99, familia: 34.99 },
      allowAdditions: true
    },
    {
      id: "frango-catupiry",
      category: "pizzas",
      active: true,
      name: "Frango + catupiry",
      description: "Frango desfiado temperado, coberto com generosas camadas de Catupiry cremoso sobre base de molho de tomate e mussarela.",
      image: "assets/massari/frango-catupiry.jpg",
      prices: { brotinho: 11.99, familia: 34.99 },
      allowAdditions: true
    },
    {
      id: "frango-cheddar",
      category: "pizzas",
      active: true,
      name: "Frango + cheddar",
      description: "Frango desfiado bem temperado, mussarela derretida e cheddar cremoso que traz um sabor marcante e irresistível.",
      image: "assets/massari/frango-cheddar.jpg",
      prices: { brotinho: 11.99, familia: 34.99 },
      allowAdditions: true
    },
    {
      id: "calabresa",
      category: "pizzas",
      active: true,
      name: "Calabresa",
      description: "Calabresa fatiada, cebola fresca, mussarela e molho de tomate, finalizada com orégano.",
      image: "assets/massari/calabresa.jpg",
      prices: { brotinho: 11.99, familia: 29.99 },
      allowAdditions: true
    },
    {
      id: "presunto",
      category: "pizzas",
      active: true,
      name: "Presunto",
      description: "Molho de tomate, mussarela derretida e fatias de presunto selecionado, finalizada com orégano.",
      image: "assets/massari/presunto.jpg",
      prices: { brotinho: 11.99, familia: 29.99 },
      allowAdditions: true
    },
    {
      id: "bacon",
      category: "pizzas",
      active: true,
      name: "Bacon",
      description: "Cubos de bacon crocante sobre mussarela derretida e molho de tomate, trazendo sabor intenso em cada pedaço.",
      image: "assets/massari/bacon.jpg",
      prices: { brotinho: 11.99, familia: 29.99 },
      allowAdditions: true
    },
    {
      id: "mussarela",
      category: "pizzas",
      active: true,
      name: "Mussarela",
      description: "Clássica pizza de mussarela com molho de tomate e toque de orégano.",
      image: "assets/massari/mussarela.jpg",
      prices: { brotinho: 11.99, familia: 29.99 },
      allowAdditions: true
    },
    {
      id: "coca-cola-2l",
      category: "drinks",
      active: true,
      name: "Coca-Cola 2L",
      description: "Refrigerante 2 litros para acompanhar a pizza.",
      image: "",
      price: 12
    },
    {
      id: "guarana-2l",
      category: "drinks",
      active: true,
      name: "Guaraná 2L",
      description: "Refrigerante 2 litros.",
      image: "",
      price: 10
    }
  ]
};
