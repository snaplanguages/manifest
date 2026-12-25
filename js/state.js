const THEME_COLORS = {
  pink: '#ffd6e4',
  lilac: '#e6dbff',
  matcha: '#d5f2de',
  sky: '#d4ecff',
  peach: '#ffe2cc'
};

const DAILY_AFFIRMATIONS = [
  '“I am becoming the happiest, healthiest version of myself.”',
  '“Good things are quietly finding their way to me in 2027.”',
  '“I deserve a soft life filled with peace, love, and growth.”',
  '“Every small step I take today builds my dream future.”',
  '“I trust my timing and bloom at my own beautiful pace.”',
  '“2027 is my gentle, glowing, unforgettable chapter.”'
];

const FORTUNES = [
  'Hôm nay là ngày hoàn hảo để bắt đầu một thói quen nhỏ ✨',
  'Một điều bất ngờ dịu dàng đang trên đường đến với bạn 💌',
  'Hãy tự thưởng cho mình một ly nước ngon và nghỉ ngơi sớm nhé 🍓',
  'Kiên trì thêm một chút nữa, phiên bản tuyệt vời nhất đang chờ bạn 🌷',
  'Bạn đang làm tốt hơn bạn nghĩ rất nhiều đó! 🎀'
];

function makeFallbackImg(emoji, bg1, bg2, label) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="420" viewBox="0 0 600 420"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bg1}"/><stop offset="100%" stop-color="${bg2}"/></linearGradient></defs><rect width="600" height="420" fill="url(#g)"/><text x="300" y="195" font-size="88" text-anchor="middle">${emoji}</text><text x="300" y="275" font-family="sans-serif" font-size="26" fill="#6b3d52" text-anchor="middle">${label}</text></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

function createDefaultCategories() {
  return [
    { id:'self-love', emoji:'🎀', sticker:'🪞', title:'Self-love & Glow Up', subtitle:'Nâng cấp bản thân', color:'#ffe8f0', photo:'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=700&q=80', caption:'Soft glow, gentle confidence', fallback:makeFallbackImg('🎀','#ffe0ec','#fff0f6','Self-love'), affirmation:'“I am becoming more confident, beautiful and authentic every day.”', goals:[{id:'sl1',text:'Chăm sóc da đều đặn.',done:false},{id:'sl2',text:'Ăn mặc đẹp, tìm được phong cách cá nhân.',done:false},{id:'sl3',text:'Tự tin hơn khi giao tiếp.',done:false},{id:'sl4',text:'Yêu thương và chấp nhận chính mình.',done:false}] },
    { id:'study-career', emoji:'📚', sticker:'🎓', title:'Study & Career', subtitle:'Học tập và sự nghiệp', color:'#f1eaff', photo:'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=700&q=80', caption:'Romanticizing my study era', fallback:makeFallbackImg('📚','#ebe0ff','#f7f2ff','Study & Career'), affirmation:'“I am focused, capable and successful.”', goals:[{id:'sc1',text:'Đạt kết quả học tập tốt.',done:false},{id:'sc2',text:'Học thêm kỹ năng mới.',done:false},{id:'sc3',text:'Nâng cao trình độ ngoại ngữ.',done:false},{id:'sc4',text:'Hoàn thành các chứng chỉ mong muốn.',done:false}] },
    { id:'money', emoji:'💰', sticker:'✨', title:'Money & Abundance', subtitle:'Tài chính', color:'#fff6d6', photo:'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=700&q=80', caption:'Calm mind & wise abundance', fallback:makeFallbackImg('💰','#fff2bd','#fffbe6','Money'), affirmation:'“I welcome abundance and manage my money wisely.”', goals:[{id:'mn1',text:'Xây dựng thói quen tiết kiệm.',done:false},{id:'mn2',text:'Quản lý chi tiêu thông minh.',done:false},{id:'mn3',text:'Có thêm nguồn thu nhập phù hợp.',done:false}] },
    { id:'health', emoji:'🍓', sticker:'🧘‍♀️', title:'Health & Wellness', subtitle:'Sức khỏe', color:'#e5f8ee', photo:'https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&w=700&q=80', caption:'Nourish my body with love', fallback:makeFallbackImg('🍓','#d8f5e6','#f2fcf7','Health'), affirmation:'“My body deserves love, care and nourishment.”', goals:[{id:'hl1',text:'Ngủ đủ giấc & uống đủ nước.',done:false},{id:'hl2',text:'Tập thể dục đều đặn.',done:false},{id:'hl3',text:'Chăm sóc sức khỏe tinh thần.',done:false}] },
    { id:'love', emoji:'💌', sticker:'🧸', title:'Love & Relationships', subtitle:'Tình yêu và các mối quan hệ', color:'#ffe5ee', photo:'https://images.unsplash.com/photo-1518199266791-5375a83190b7?auto=format&fit=crop&w=700&q=80', caption:'Surrounded by warm hearts', fallback:makeFallbackImg('💌','#ffd9e6','#fff2f6','Love'), affirmation:'“I attract healthy, loving and supportive relationships.”', goals:[{id:'lv1',text:'Có những mối quan hệ lành mạnh.',done:false},{id:'lv2',text:'Dành nhiều thời gian hơn cho gia đình.',done:false},{id:'lv3',text:'Xây dựng ranh giới cá nhân.',done:false}] },
    { id:'travel', emoji:'✈️', sticker:'☁️', title:'Travel & Experiences', subtitle:'Du lịch và trải nghiệm', color:'#e5f3ff', photo:'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=700&q=80', caption:'Collecting sunny memories', fallback:makeFallbackImg('✈️','#d9eeff','#f2f9ff','Travel'), affirmation:'“I am open to beautiful new experiences.”', goals:[{id:'tr1',text:'Khám phá những địa điểm mới.',done:false},{id:'tr2',text:'Lưu giữ những kỷ niệm đẹp.',done:false}] },
    { id:'lifestyle', emoji:'🏡', sticker:'🕯️', title:'Dream Lifestyle', subtitle:'Cuộc sống mơ ước', color:'#ffecdf', photo:'https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=700&q=80', caption:'Cozy corner & slow mornings', fallback:makeFallbackImg('🏡','#ffe2ce','#fff5ee','Lifestyle'), affirmation:'“I am creating a life that feels like home.”', goals:[{id:'lf1',text:'Trang trí góc học tập aesthetic.',done:false},{id:'lf2',text:'Xây dựng routine sáng và tối.',done:false}] },
    { id:'growth', emoji:'🌷', sticker:'📖', title:'Personal Growth', subtitle:'Phát triển nội tâm', color:'#f9e8ff', photo:'https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=700&q=80', caption:'Quiet growth, peaceful heart', fallback:makeFallbackImg('🌷','#f3dcff','#fbf2ff','Growth'), affirmation:'“I grow at my own pace.”', goals:[{id:'gr1',text:'Viết nhật ký & đọc thêm nhiều sách.',done:false},{id:'gr2',text:'Kiên trì và kỷ luật hơn.',done:false}] }
  ];
}

const DEFAULT_STATE = {
  version: 4,
  userName: '',
  theme: 'pink',
  customColor: '',
  scriptFont: 'Dancing Script',
  mood: '',
  wordOfYear: 'Bloom',
  affirmationIndex: 0,
  reduceMotion: false,
  activeMonth: 1,
  monthlyFocus: {
    1: 'Khởi đầu năm 2027 nhẹ nhàng: sắp xếp lại bàn học, ngủ trước 23h và viết 3 điều biết ơn mỗi tối.',
    2:'',3:'',4:'',5:'',6:'',7:'',8:'',9:'',10:'',11:'',12:''
  },
  futureLetter: 'Gửi tôi của cuối năm 2027,\n\nMình hy vọng lúc đọc lại những dòng này, cậu đã đi qua một năm thật dịu dàng và rực rỡ. ♡',
  streak: { days: 0, totalSessions: 0, lastDate: '' },
  routine: {
    morningManifestId: 'mf_default_1',
    morningTime: '07:00',
    nightManifestId: 'mf_default_1',
    nightTime: '22:00'
  },
  // Thêm vào trong đối tượng DEFAULT_STATE (ngay dưới smallWins: []):
  soundscape: {
    lastTrackId: 'freq-432',
    favorites: ['freq-432', 'freq-528'],
    volume: 0.25,
    loop: true
  },
  activeBoardId: 'board_2027',
  boards: [
    {
      id: 'board_2027',
      name: 'My 2027 Dream Life',
      archived: false,
      biggestDream: {
        title: 'Trở thành phiên bản tự tin, độc lập và hạnh phúc nhất của chính mình',
        message: 'Mọi ước mơ đều bắt đầu từ một bước nhỏ hôm nay. Tin vào bản thân nhé!',
        photo: 'https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=800&q=80',
        caption: 'My biggest glowing dream in 2027 ✨',
        fallback: makeFallbackImg('🌟', '#ffe6f0', '#f0e6ff', 'My Biggest Dream')
      },
      categories: createDefaultCategories()
    }
  ],
  activeManifestId: 'mf_default_1',
  manifests: [
    {
      id: 'mf_default_1',
      title: 'Khởi đầu nhẹ nhàng 2027',
      topics: ['bản thân', 'phát triển nội tâm'],
      desire: 'Xây dựng nhịp sống bình an, kỷ luật dịu dàng và tự tin mỗi ngày.',
      boardId: 'board_2027',
      favorite: true,
      status: 'Đang thực hành',
      createdAt: '2026-12-25',
      durationMin: 10,
      lines: [
        'Mình cho phép bản thân phát triển theo nhịp điệu riêng, dịu dàng nhưng vững vàng.',
        'Mỗi ngày mình vun đắp thêm một thói quen nhỏ giúp cơ thể và tâm trí khỏe mạnh hơn.',
        'Mình biết ơn những bài học đã qua và đón nhận những cơ hội phù hợp trong năm 2027.',
        'Mình bình an, tự tin và sẵn sàng hành động từng bước nhỏ cho điều mình mong muốn.',
        'Mình xứng đáng với một cuộc sống nhẹ nhàng, đủ đầy và tràn ngập yêu thương.'
      ]
    }
  ],
  journal369: {},
  scripting: [],
  gratitude: [],
  smallWins: []
};

function buildChatGPTPrompt({ lang, topics, desire, emotion, style, length }) {
  const topicText = topics.length ? topics.join(', ') : 'bản thân';
  return `Hãy viết cho mình một đoạn manifest bằng ${lang}, theo chủ đề ${topicText}. Mong muốn cụ thể của mình là ${desire || 'sống bình an, tự tin và phát triển mỗi ngày'}. Mình muốn cảm thấy ${emotion || 'nhẹ nhàng và biết ơn'}. Giọng văn ${style}, độ dài ${length}. Hãy viết ở ngôi thứ nhất, tự nhiên, dễ đọc thành tiếng, tập trung vào điều mình có thể vun đắp và những hành động phù hợp. Tránh hứa chắc kết quả, tránh gây áp lực và không dùng câu phủ định nặng nề. Trả về một đoạn manifest liền mạch và 5 câu affirmation ngắn để mình có thể nghe lặp lại.`;
}
