/**
 * Development seed data for StockSmart.
 * Contains the sample NSE universe, the full Learning Center curriculum
 * (10 lessons + 10 MCQ quizzes) and demo learner accounts.
 *
 * Fundamentals (P/E, EPS, market cap) are illustrative reference figures used
 * for teaching and are clearly presented as such inside the app.
 */

const INITIAL_BALANCE = 100000;

/* ------------------------------------------------------------------ */
/* Stocks                                                              */
/* ------------------------------------------------------------------ */

const stocks = [
  {
    symbol: 'RELIANCE',
    name: 'Reliance Industries',
    sector: 'Energy',
    industry: 'Refineries & Petrochemicals',
    exchange: 'NSE',
    basePrice: 1428.5,
    volatility: 0.0155,
    marketCapCr: 1930000,
    peRatio: 28.4,
    eps: 50.3,
    dividendYield: 0.35,
    bookValue: 612.4,
    description:
      'India largest private-sector company with businesses spanning oil-to-chemicals, retail, digital services (Jio) and new energy.',
  },
  {
    symbol: 'TCS',
    name: 'Tata Consultancy Services',
    sector: 'Information Technology',
    industry: 'IT Services & Consulting',
    exchange: 'NSE',
    basePrice: 3865.2,
    volatility: 0.0142,
    marketCapCr: 1402000,
    peRatio: 30.1,
    eps: 128.4,
    dividendYield: 1.15,
    bookValue: 245.8,
    description:
      'Global IT services and consulting firm - one of the largest employers of software professionals in India.',
  },
  {
    symbol: 'INFY',
    name: 'Infosys',
    sector: 'Information Technology',
    industry: 'IT Services & Consulting',
    exchange: 'NSE',
    basePrice: 1642.75,
    volatility: 0.0151,
    marketCapCr: 681000,
    peRatio: 26.7,
    eps: 61.5,
    dividendYield: 2.35,
    bookValue: 214.6,
    description:
      'Multinational IT services company known for digital transformation, cloud and outsourcing engagements worldwide.',
  },
  {
    symbol: 'HDFCBANK',
    name: 'HDFC Bank',
    sector: 'Banking & Financial Services',
    industry: 'Private Sector Bank',
    exchange: 'NSE',
    basePrice: 1682.4,
    volatility: 0.0128,
    marketCapCr: 1281000,
    peRatio: 19.2,
    eps: 87.6,
    dividendYield: 1.25,
    bookValue: 672.3,
    description:
      'One of India largest private banks, strong in retail lending, corporate banking and digital payments.',
  },
  {
    symbol: 'ICICIBANK',
    name: 'ICICI Bank',
    sector: 'Banking & Financial Services',
    industry: 'Private Sector Bank',
    exchange: 'NSE',
    basePrice: 1248.6,
    volatility: 0.0136,
    marketCapCr: 884000,
    peRatio: 18.4,
    eps: 67.9,
    dividendYield: 0.75,
    bookValue: 389.5,
    description:
      'Major private sector bank offering retail, corporate and treasury services across India and select overseas markets.',
  },
  {
    symbol: 'SBIN',
    name: 'State Bank of India',
    sector: 'Banking & Financial Services',
    industry: 'Public Sector Bank',
    exchange: 'NSE',
    basePrice: 812.35,
    volatility: 0.0163,
    marketCapCr: 725000,
    peRatio: 10.6,
    eps: 76.6,
    dividendYield: 1.65,
    bookValue: 468.2,
    description:
      'India largest public sector bank with the widest branch network and a dominant position in savings and agriculture credit.',
  },
  {
    symbol: 'ITC',
    name: 'ITC Limited',
    sector: 'Consumer Goods',
    industry: 'FMCG - Tobacco & Foods',
    exchange: 'NSE',
    basePrice: 462.8,
    volatility: 0.0119,
    marketCapCr: 578000,
    peRatio: 27.9,
    eps: 16.6,
    dividendYield: 2.85,
    bookValue: 55.4,
    description:
      'Diversified conglomerate with cigarettes, FMCG, hotels, paperboards and agri-business segments.',
  },
  {
    symbol: 'WIPRO',
    name: 'Wipro',
    sector: 'Information Technology',
    industry: 'IT Services & Consulting',
    exchange: 'NSE',
    basePrice: 298.45,
    volatility: 0.0168,
    marketCapCr: 312000,
    peRatio: 21.3,
    eps: 14.0,
    dividendYield: 1.95,
    bookValue: 61.7,
    description:
      'IT consulting and outsourcing company with services spanning cloud, cybersecurity, data and applications.',
  },
  {
    symbol: 'TATAMOTORS',
    name: 'Tata Motors',
    sector: 'Automobiles',
    industry: 'Passenger & Commercial Vehicles',
    exchange: 'NSE',
    basePrice: 786.9,
    volatility: 0.0196,
    marketCapCr: 289000,
    peRatio: 9.8,
    eps: 80.3,
    dividendYield: 0.65,
    bookValue: 341.2,
    description:
      'Indian automaker making passenger vehicles, commercial vehicles and electric vehicles, also parent of Jaguar Land Rover.',
  },
  {
    symbol: 'BHARTIARTL',
    name: 'Bharti Airtel',
    sector: 'Telecommunications',
    industry: 'Telecom Services',
    exchange: 'NSE',
    basePrice: 1584.2,
    volatility: 0.0147,
    marketCapCr: 954000,
    peRatio: 42.6,
    eps: 37.2,
    dividendYield: 0.45,
    bookValue: 132.9,
    description:
      'Telecommunications major offering mobile, broadband and enterprise connectivity across India and Africa.',
  },
];

/* ------------------------------------------------------------------ */
/* Learning Center - 10 beginner lessons (SDG 4)                       */
/* ------------------------------------------------------------------ */

const lessons = [
  {
    slug: 'what-is-the-stock-market',
    title: 'What is the Stock Market?',
    category: 'Basics',
    order: 1,
    readingMinutes: 6,
    summary:
      'Understand why stock markets exist, how prices move and what happens when you buy a share.',
    keyTakeaways: [
      'A stock market is a marketplace for ownership slices of companies.',
      'Prices move because of supply, demand and expectations about the future.',
      'You can practise here with virtual money before risking anything real.',
    ],
    content: [
      {
        heading: 'A marketplace for ownership',
        paragraphs: [
          'A stock market is a regulated marketplace where buyers and sellers trade ownership slices of publicly listed companies. Each slice is called a share or a stock. When you buy one share of a company, you become a part-owner of that business - however small that ownership may be.',
          'Companies list their shares to raise capital: they sell ownership to the public and use the money to build factories, fund research or repay debt. Investors buy those shares hoping the business grows and the share price rises over time.',
        ],
        callout: 'StockSmart is a simulator. Every rupee here is virtual - you can learn the mechanics without any financial risk.',
      },
      {
        heading: 'How prices move',
        paragraphs: [
          'Share prices are set by supply and demand. If more people want to buy a share than sell it, the price rises; if more people want to exit, the price falls.',
          'What creates that demand? Company results, interest rates, government policy, sector news, global events and - importantly - investor sentiment. Two investors can look at the same news and reach opposite conclusions, which is exactly why prices move.',
        ],
        bullets: [
          'Positive expectations about earnings usually push prices up.',
          'Weak results or bad news usually push prices down.',
          'Markets price in the future, not just the past - that is why prices can fall even when a company reports good results.',
        ],
      },
      {
        heading: 'Primary vs secondary market',
        paragraphs: [
          'In the primary market a company issues fresh shares (for example through an IPO) and receives the money directly. In the secondary market - the part most people mean by "the stock market" - investors trade existing shares with each other, and the company receives nothing from those trades.',
        ],
      },
    ],
  },
  {
    slug: 'nse-and-bse',
    title: 'What are NSE and BSE?',
    category: 'Market Structure',
    order: 2,
    readingMinutes: 5,
    summary:
      'The two major Indian exchanges, how they differ and why most traders use NSE for equities.',
    keyTakeaways: [
      'NSE (1992) and BSE (1875) are India two main stock exchanges.',
      'Both are regulated by SEBI, which protects investor interests.',
      'StockSmart simulates NSE-style trading with T+1 settlement concepts explained.',
    ],
    content: [
      {
        heading: 'Two exchanges, one regulator',
        paragraphs: [
          'BSE (Bombay Stock Exchange), established in 1875, is Asia oldest stock exchange. NSE (National Stock Exchange), founded in 1992, introduced fully electronic trading and today handles the largest share of equity volume in India.',
          'Both exchanges are regulated by SEBI (Securities and Exchange Board of India), which oversees listing rules, broker conduct, disclosure requirements and investor protection.',
        ],
      },
      {
        heading: 'How they differ',
        paragraphs: [
          'For a beginner the practical difference is small: most large companies are listed on both exchanges, and prices are nearly identical because of arbitrage. NSE is generally preferred for intraday and derivatives trading due to higher liquidity, while BSE has a longer history and a broader long-tail of smaller listings.',
        ],
        bullets: [
          'BSE - older exchange, Asia first, huge number of listed scrips.',
          'NSE - higher traded volumes, home of the NIFTY 50 index.',
          'Both use similar order types: market, limit, stop-loss.',
        ],
      },
      {
        heading: 'Index benchmarks',
        paragraphs: [
          'You will often hear "the market is up today". That refers to an index - a basket that measures the overall market. The NIFTY 50 tracks 50 large NSE stocks and the SENSEX tracks 30 large BSE stocks. They give a quick pulse of market direction.',
        ],
        callout: 'An index is a measuring instrument, not something you can buy directly - you invest in index funds that mirror it.',
      },
    ],
  },
  {
    slug: 'what-are-shares',
    title: 'What are Shares?',
    category: 'Basics',
    order: 3,
    readingMinutes: 6,
    summary:
      'What a share represents, how ownership and dividends work, and what makes share prices change.',
    keyTakeaways: [
      'A share is a unit of ownership in a company.',
      'Shareholders can gain through price appreciation and dividends.',
      'Equity is riskier than debt but offers higher long-run potential.',
    ],
    content: [
      {
        heading: 'A slice of the company',
        paragraphs: [
          'If a company issues 1 crore shares and you buy 1,000 of them, you own 0.01% of that business. That ownership comes with rights: voting on key resolutions, receiving dividends when declared, and a claim on assets if the company is wound up (after creditors are paid).',
        ],
      },
      {
        heading: 'Two ways to earn',
        paragraphs: [
          'Capital appreciation: you buy at 1,000 and later sell at 1,250 - a 25% gain before taxes. Dividends: profitable companies sometimes distribute a portion of earnings to shareholders, usually credited directly to your bank account.',
          'Not all companies pay dividends. Fast-growing firms often reinvest every rupee back into the business, expecting that reinvestment to increase the share price instead.',
        ],
        bullets: [
          'Price return = (selling price - buying price) / buying price.',
          'Dividend yield = annual dividend / share price, expressed as a percentage.',
          'Total return = price return + dividend return.',
        ],
      },
      {
        heading: 'Why prices change',
        paragraphs: [
          'A share price is the market current best guess of a company future cash flows, discounted for risk. New information - quarterly results, a new product, a change in interest rates - forces that guess to be revised, and the price moves instantly.',
        ],
        callout: 'Higher potential return always comes with higher risk. There is no risk-free equity return.',
      },
    ],
  },
  {
    slug: 'what-is-an-ipo',
    title: 'What is an IPO?',
    category: 'Market Structure',
    order: 4,
    readingMinutes: 6,
    summary:
      'How companies go public, how allotment works, and what listing-day gains and losses really mean.',
    keyTakeaways: [
      'An IPO is a company first sale of shares to the public.',
      'Retail investors apply through ASBA-linked bids at a fixed price or price band.',
      'IPO allotment is a lottery when subscriptions exceed availability.',
    ],
    content: [
      {
        heading: 'Going public',
        paragraphs: [
          'An Initial Public Offering (IPO) is the process by which a private company offers its shares to the public for the first time and gets listed on an exchange. The money raised goes to the company (with some shareholders selling existing stakes, which goes to them).',
          'Before an IPO the company files a Red Herring Prospectus (RHP) with SEBI, disclosing financials, risks, objects of the issue and the price band.',
        ],
      },
      {
        heading: 'Applying and allotment',
        paragraphs: [
          'Retail investors bid within a price band in multiples of the lot size, using UPI/ASBA. If the issue is oversubscribed - meaning more demand than shares available - allotment happens through a lottery. Many applicants receive zero shares.',
        ],
        bullets: [
          'Oversubscription does not guarantee profit - it only indicates demand.',
          'The share price on listing day is set by market demand, not by the company.',
          'Grey Market Premium (GMP) is an informal indicator, not a reliable signal.',
        ],
      },
      {
        heading: 'Listing day and after',
        paragraphs: [
          'On listing day the stock opens at whatever price buyers and sellers agree on. A strong listing does not make a company a good long-term investment, and a weak listing does not automatically make it bad. Valuation, execution and cash flows matter over years, not hours.',
        ],
        callout: 'Apply to an IPO because you understand the business - not because the GMP looks exciting.',
      },
    ],
  },
  {
    slug: 'pe-ratio',
    title: 'What is the P/E Ratio?',
    category: 'Valuation',
    order: 5,
    readingMinutes: 5,
    summary:
      'The most quoted valuation multiple - what it measures, how to interpret it and where it misleads.',
    keyTakeaways: [
      'P/E = share price divided by earnings per share.',
      'A high P/E means investors expect strong future growth.',
      'P/E only compares meaningfully between similar companies.',
    ],
    content: [
      {
        heading: 'Paying for a rupee of earnings',
        paragraphs: [
          'The Price-to-Earnings ratio tells you how many rupees the market is willing to pay for each rupee of annual profit a company generates. If a stock trades at 600 and its earnings per share is 30, the P/E is 20 - you are paying 20 rupees for 1 rupee of yearly earnings.',
        ],
        callout: 'P/E = Market price per share / Earnings per share (EPS)',
      },
      {
        heading: 'Reading the number',
        paragraphs: [
          'A high P/E usually means investors expect strong future growth and are willing to pay a premium today. A low P/E can mean the stock is cheap - or that the market expects earnings to fall. Neither extreme is automatically good or bad.',
        ],
        bullets: [
          'Compare P/E with the company own history and with close competitors.',
          'Cyclical industries (metals, autos) often show low P/E at peak earnings - a classic trap.',
          'A company with no earnings has an undefined or negative P/E.',
        ],
      },
      {
        heading: 'Limitations',
        paragraphs: [
          'P/E ignores debt, cash on the balance sheet, and accounting differences between companies. Use it as one input alongside P/B, EV/EBITDA, return on equity and, above all, understanding of the business.',
        ],
      },
    ],
  },
  {
    slug: 'eps',
    title: 'What is EPS?',
    category: 'Valuation',
    order: 6,
    readingMinutes: 5,
    summary:
      'Earnings per share - the bottom line of the income statement translated per share.',
    keyTakeaways: [
      'EPS = net profit divided by the number of outstanding shares.',
      'Rising EPS driven by real profit growth is a healthy sign.',
      'Share buybacks can raise EPS without increasing profit.',
    ],
    content: [
      {
        heading: 'Profit, per share',
        paragraphs: [
          'Earnings Per Share converts a company total profit into a per-share figure so investors can compare companies of different sizes. If a company earns 500 crore profit on 100 crore shares, its EPS is 5 rupees.',
        ],
        callout: 'EPS = (Net profit - Preference dividends) / Weighted average number of shares outstanding',
      },
      {
        heading: 'Basic vs diluted',
        paragraphs: [
          'Basic EPS uses the shares currently outstanding. Diluted EPS also assumes that options, warrants and convertible instruments turn into shares - giving a more conservative picture of your ownership.',
        ],
        bullets: [
          'Basic EPS is what most headline numbers refer to.',
          'Diluted EPS matters when a company has large employee stock option plans.',
          'Consistently rising EPS with steady share count signals genuine growth.',
        ],
      },
      {
        heading: 'EPS growth and P/E together',
        paragraphs: [
          'EPS is the "E" in P/E. If a stock has a P/E of 30 but EPS is growing 40% a year, the effective future P/E falls quickly - that is the growth-investor argument. If EPS is shrinking, today P/E understates the real price you are paying.',
        ],
      },
    ],
  },
  {
    slug: 'market-capitalization',
    title: 'What is Market Capitalization?',
    category: 'Valuation',
    order: 7,
    readingMinutes: 5,
    summary:
      'How the market sizes companies, the large/mid/small classification and why it matters for risk.',
    keyTakeaways: [
      'Market cap = share price x total number of shares.',
      'It is the market current price tag for the whole company.',
      'Size categories carry different volatility and liquidity profiles.',
    ],
    content: [
      {
        heading: 'Sizing the company',
        paragraphs: [
          'Market capitalisation is the total value the market places on all of a company outstanding shares. A company with 100 crore shares trading at 500 has a market cap of 50,000 crore - that is the price tag for the entire business.',
        ],
        callout: 'Market cap = Current share price x Total outstanding shares',
      },
      {
        heading: 'Large, mid and small cap',
        paragraphs: [
          'Indian investors commonly classify stocks by size: large caps are typically the biggest and most established companies, mid caps are the next tier with higher growth potential, and small caps are smaller businesses with the highest volatility.',
        ],
        bullets: [
          'Large cap - relatively stable, liquid, moderate growth.',
          'Mid cap - faster growth potential, higher swings.',
          'Small cap - highest growth and highest risk, lower liquidity.',
        ],
      },
      {
        heading: 'Market cap vs stock price',
        paragraphs: [
          'A high share price does not mean an expensive company, and a low share price does not mean a cheap one. Always compare market cap (and valuation ratios) rather than raw share prices.',
        ],
      },
    ],
  },
  {
    slug: 'diversification',
    title: 'What is Diversification?',
    category: 'Risk Management',
    order: 8,
    readingMinutes: 6,
    summary:
      'Why spreading money across assets reduces the damage any single mistake can do.',
    keyTakeaways: [
      'Diversification means not putting all your capital in one place.',
      'It reduces unsystematic (company-specific) risk, not market risk.',
      'Sector spread matters as much as the number of stocks.',
    ],
    content: [
      {
        heading: 'Do not carry one basket',
        paragraphs: [
          'The oldest investing lesson - "do not put all your eggs in one basket" - describes diversification. By owning several companies across different sectors, a poor result in one holding is cushioned by the others.',
          'In StockSmart, the Risk Analysis page measures exactly this: it warns you when any single stock exceeds 50% of your invested capital and scores your diversification from 0 to 100.',
        ],
      },
      {
        heading: 'What it can and cannot do',
        paragraphs: [
          'Diversification removes company-specific risk - a factory fire, a failed product, a fraud. It cannot remove market risk: if the whole market falls, a diversified equity portfolio still falls, just usually less than a single stock.',
        ],
        bullets: [
          'Spread across at least 4-6 stocks from unrelated sectors.',
          'Adding assets that move differently (equity + gold + bonds) diversifies further.',
          'Over-diversifying into 30+ stocks turns you into an index fund with higher effort.',
        ],
        callout: 'Diversification is insurance against ignorance - it reduces the cost of not knowing everything.',
      },
      {
        heading: 'Concentration risk',
        paragraphs: [
          'The opposite of diversification is concentration. Putting 80% of capital in one stock can feel great when it rises - and catastrophic when it does not. Famous corporate failures have repeatedly taught this lesson to experienced investors.',
        ],
      },
    ],
  },
  {
    slug: 'portfolio-risk',
    title: 'What is Portfolio Risk?',
    category: 'Risk Management',
    order: 9,
    readingMinutes: 6,
    summary:
      'Volatility, concentration, drawdown and how to think about the risk in your own holdings.',
    keyTakeaways: [
      'Risk is the possibility that your actual return differs from what you expected.',
      'Volatility and drawdown are two ways to measure it.',
      'Your holding weights determine most of your portfolio risk.',
    ],
    content: [
      {
        heading: 'Risk is uncertainty, not just loss',
        paragraphs: [
          'Portfolio risk is the chance that your investments deliver a return different from what you expected - in either direction. Investors usually focus on downside risk: how much value can evaporate before you recover.',
        ],
        bullets: [
          'Volatility - how sharply and how often prices move up and down.',
          'Drawdown - the peak-to-trough fall of your portfolio value.',
          'Concentration - how much of your capital depends on one outcome.',
        ],
      },
      {
        heading: 'Where your risk comes from',
        paragraphs: [
          'Company-specific risk can be diversified away; market-wide risk (recession, interest rate hikes, global crises) affects almost everything at once. Your asset allocation - how much sits in equity, cash or other assets - sets the overall level of risk you carry.',
        ],
      },
      {
        heading: 'Managing risk like a learner',
        paragraphs: [
          'Start by measuring: know your largest holding weight, your sector exposure and how far your portfolio can fall in a bad month. Then act: trim oversized positions, add uncorrelated ones, and keep a cash buffer so you are never forced to sell at the worst moment.',
        ],
        callout: 'Risk management is not about avoiding loss entirely - it is about deciding how much loss you can afford before you invest.',
      },
    ],
  },
  {
    slug: 'investing-vs-trading',
    title: 'Investing vs Trading',
    category: 'Strategy',
    order: 10,
    readingMinutes: 5,
    summary:
      'Two different disciplines with different time horizons, skills and failure modes.',
    keyTakeaways: [
      'Investing targets long-term compounding from business growth.',
      'Trading targets shorter-term price movements and needs discipline.',
      'Pick one deliberately - mixing them randomly is the most common mistake.',
    ],
    content: [
      {
        heading: 'The core difference',
        paragraphs: [
          'An investor buys a business expecting its value to compound over years: they care about earnings, management and competitive advantage. A trader buys and sells to profit from price movements over days, weeks or months - they care about trend, momentum and risk-reward ratios.',
        ],
        bullets: [
          'Investor - time horizon of years, lower monitoring frequency, focuses on fundamentals.',
          'Trader - time horizon of days to months, frequent monitoring, focuses on price action.',
          'Both require discipline; only one of them requires a plan you actually follow.',
        ],
      },
      {
        heading: 'Costs and taxes',
        paragraphs: [
          'Frequent trading multiplies brokerage, STT and slippage costs, which quietly eat returns. Long-term investing benefits from compounding and, in India, from lower long-term capital gains rates on listed equity held beyond the specified holding period.',
        ],
      },
      {
        heading: 'Which suits you?',
        paragraphs: [
          'Ask yourself honestly: do you have time to watch markets daily, handle losing streaks emotionally, and follow a written strategy? If not, investing in a diversified portfolio is usually the better default. StockSmart lets you experiment with both at zero financial risk.',
        ],
        callout: 'Decide your style before you place your first trade - not after your first loss.',
      },
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Quizzes - 4 MCQs each, graded server-side                          */
/* ------------------------------------------------------------------ */

const quizzes = [
  {
    slug: 'quiz-stock-market-basics',
    title: 'Quiz: Stock Market Basics',
    description: 'Test your understanding of what a stock market is and how prices move.',
    lessonSlug: 'what-is-the-stock-market',
    passScore: 60,
    questions: [
      {
        question: 'What does buying a share of a company actually make you?',
        options: [
          'A creditor of the company',
          'A part-owner of the company',
          'An employee of the company',
          'A guarantor of returns',
        ],
        answerIndex: 1,
        explanation:
          'A share is a unit of ownership. Shareholders own a proportional slice of the business, not a guaranteed claim on returns.',
      },
      {
        question: 'What primarily causes a share price to change during the day?',
        options: [
          'The company fixed product price',
          'Changes in government currency notes',
          'Supply and demand from market participants',
          'The stock exchange closing time',
        ],
        answerIndex: 2,
        explanation:
          'Prices are set by the balance of buyers and sellers, driven by new information and expectations.',
      },
      {
        question: 'In which market does the company receive money directly from share sales?',
        options: ['Secondary market', 'Primary market', 'Grey market', 'Commodity market'],
        answerIndex: 1,
        explanation:
          'The primary market is where a company issues fresh shares (IPO) and receives the proceeds.',
      },
      {
        question: 'Why can a stock fall even after reporting good quarterly results?',
        options: [
          'Because the market had already expected better results',
          'Because good results are illegal',
          'Because exchanges always reverse gains',
          'Because dividends must be paid first',
        ],
        answerIndex: 0,
        explanation:
          'Markets price the future. If results are good but worse than expected, prices often fall.',
      },
    ],
  },
  {
    slug: 'quiz-exchanges-regulators',
    title: 'Quiz: NSE, BSE and SEBI',
    description: 'How well do you know the structure of the Indian market?',
    lessonSlug: 'nse-and-bse',
    passScore: 60,
    questions: [
      {
        question: 'Which Indian exchange was established first?',
        options: ['NSE', 'BSE', 'SEBI', 'MCX'],
        answerIndex: 1,
        explanation: 'BSE was established in 1875, making it Asia oldest stock exchange.',
      },
      {
        question: 'What does the NIFTY 50 represent?',
        options: [
          'The 50 largest companies on NSE',
          'The 50 most profitable companies in India',
          'A list of 50 government bonds',
          'The number of exchanges in India',
        ],
        answerIndex: 0,
        explanation:
          'The NIFTY 50 is an index of 50 large-cap stocks listed on the National Stock Exchange.',
      },
      {
        question: 'Who regulates stock exchanges and brokers in India?',
        options: ['RBI only', 'SEBI', 'NSE board', 'The Ministry of Education'],
        answerIndex: 1,
        explanation:
          'SEBI (Securities and Exchange Board of India) is the market regulator protecting investor interests.',
      },
      {
        question: 'Which exchange is generally preferred for high-volume intraday trading today?',
        options: ['BSE', 'NSE', 'Both equally at all times', 'Neither'],
        answerIndex: 1,
        explanation:
          'NSE handles the largest share of equity volumes, giving better liquidity for active trading.',
      },
    ],
  },
  {
    slug: 'quiz-shares-ipo',
    title: 'Quiz: Shares and IPOs',
    description: 'Ownership rights, dividends and the IPO process.',
    lessonSlug: 'what-are-shares',
    passScore: 60,
    questions: [
      {
        question: 'If a company has 1 crore shares and you own 10,000, what percentage do you own?',
        options: ['10%', '1%', '0.1%', '0.01%'],
        answerIndex: 2,
        explanation: '10,000 shares out of 1,00,00,000 = 0.0001 = 0.1% ownership.',
      },
      {
        question: 'What is a dividend?',
        options: [
          'A fee charged by the stock exchange',
          'A portion of company profits distributed to shareholders',
          'A loan given by shareholders to the company',
          'A tax on capital gains',
        ],
        answerIndex: 1,
        explanation:
          'Dividends are optional distributions of a share of profits to shareholders, decided by the board.',
      },
      {
        question: 'What happens when an IPO is oversubscribed?',
        options: [
          'Every applicant gets extra shares',
          'The company cancels the IPO',
          'Allotment happens through a lottery - some applicants get nothing',
          'The share price is permanently fixed',
        ],
        answerIndex: 2,
        explanation:
          'When demand exceeds supply, shares are allotted proportionally or by lottery; many receive zero.',
      },
      {
        question: 'What document discloses an IPO company financials and risks?',
        options: ['Balance sheet only', 'Red Herring Prospectus (RHP)', 'Annual report', 'Index fact sheet'],
        answerIndex: 1,
        explanation:
          'The RHP filed with SEBI contains financials, risk factors, objects of the issue and price band.',
      },
    ],
  },
  {
    slug: 'quiz-valuation-pe-eps',
    title: 'Quiz: P/E and EPS',
    description: 'Valuation multiples that every beginner should be comfortable with.',
    lessonSlug: 'pe-ratio',
    passScore: 60,
    questions: [
      {
        question: 'A stock trades at 900 and has an EPS of 30. What is its P/E ratio?',
        options: ['3', '30', '60', '2700'],
        answerIndex: 1,
        explanation: 'P/E = price / EPS = 900 / 30 = 30.',
      },
      {
        question: 'A very high P/E ratio usually suggests that investors...',
        options: [
          'Expect strong future earnings growth',
          'Believe the company will shut down',
          'Want to sell immediately',
          'Expect zero future growth',
        ],
        answerIndex: 0,
        explanation:
          'A premium P/E reflects expectations of above-average future growth (or lower perceived risk).',
      },
      {
        question: 'EPS is calculated by dividing profit by...',
        options: [
          'Total assets',
          'Number of outstanding shares',
          'Company revenue',
          'Number of employees',
        ],
        answerIndex: 1,
        explanation: 'EPS = net profit / weighted average number of outstanding shares.',
      },
      {
        question: 'Why can a low P/E be misleading for a cyclical company?',
        options: [
          'Because low P/E stocks are always banned',
          'Because earnings may be at a temporary peak, making the ratio look cheap',
          'Because P/E cannot be low for cyclicals',
          'Because dividends always offset it',
        ],
        answerIndex: 1,
        explanation:
          'Cyclical firms at peak earnings show low P/E right before earnings fall - the classic value trap.',
      },
    ],
  },
  {
    slug: 'quiz-market-cap',
    title: 'Quiz: Market Capitalisation',
    description: 'Size, classification and how share price relates to company value.',
    lessonSlug: 'market-capitalization',
    passScore: 60,
    questions: [
      {
        question: 'How is market capitalisation calculated?',
        options: [
          'Share price x total outstanding shares',
          'Revenue divided by share price',
          'Profit x number of employees',
          'Total assets minus liabilities',
        ],
        answerIndex: 0,
        explanation: 'Market cap = current share price multiplied by total outstanding shares.',
      },
      {
        question: 'A stock with a low share price is always...',
        options: [
          'The cheaper company',
          'Not necessarily cheaper - compare market cap and ratios instead',
          'A small-cap company',
          'Guaranteed to rise',
        ],
        answerIndex: 1,
        explanation:
          'Share price alone says nothing about valuation; a 5 rupee share can be a huge company.',
      },
      {
        question: 'Which category generally carries the highest volatility?',
        options: ['Large cap', 'Small cap', 'Index funds', 'Sovereign bonds'],
        answerIndex: 1,
        explanation:
          'Small caps have lower liquidity and higher uncertainty, producing larger price swings.',
      },
      {
        question: 'A company has 50 crore shares at 200 each. Its market cap is...',
        options: ['1,000 crore', '10,000 crore', '5,000 crore', '200 crore'],
        answerIndex: 1,
        explanation: '50 crore x 200 = 10,000 crore.',
      },
    ],
  },
  {
    slug: 'quiz-ipo',
    title: 'Quiz: The IPO Process',
    description: 'Primary markets, allotment and listing-day realities.',
    lessonSlug: 'what-is-an-ipo',
    passScore: 60,
    questions: [
      {
        question: 'Where does the money go when a company raises funds through an IPO?',
        options: [
          'To the stock exchange',
          'To the company (primary market proceeds)',
          'To other investors',
          'To SEBI',
        ],
        answerIndex: 1,
        explanation:
          'In the primary market the issuing company receives the proceeds from fresh share sales.',
      },
      {
        question: 'What is the price band in an IPO?',
        options: [
          'A fixed price set by SEBI forever',
          'The range within which investors may place their bids',
          'The lowest price the stock can ever trade at',
          'The brokerage charged on listing day',
        ],
        answerIndex: 1,
        explanation:
          'A price band lets investors bid anywhere between the floor and cap price; the final price is set from demand.',
      },
      {
        question: 'You applied for an oversubscribed IPO and received no allotment. This means...',
        options: [
          'Your UPI request failed permanently',
          'Demand exceeded available shares and the lottery went to other applicants',
          'You are banned from future IPOs',
          'The company rejected you personally',
        ],
        answerIndex: 1,
        explanation:
          'Oversubscription means there were more applications than shares; non-allotment is a normal outcome.',
      },
      {
        question: 'What is the best reason to apply to an IPO?',
        options: [
          'A high grey market premium',
          'You understand and believe in the business at a fair valuation',
          'Everyone on social media is applying',
          'IPOs always list at a premium',
        ],
        answerIndex: 1,
        explanation:
          'Grey market premiums and hype are unreliable; fundamentals and valuation are what matter long term.',
      },
    ],
  },
  {
    slug: 'quiz-eps',
    title: 'Quiz: Earnings Per Share',
    description: 'Profit translated per share - and how to read it honestly.',
    lessonSlug: 'eps',
    passScore: 60,
    questions: [
      {
        question: 'A company earns 800 crore profit with 100 crore shares outstanding. Its EPS is...',
        options: ['8 rupees', '80 rupees', '0.8 rupees', '800 rupees'],
        answerIndex: 0,
        explanation: 'EPS = 800 crore / 100 crore shares = 8 rupees per share.',
      },
      {
        question: 'Diluted EPS differs from basic EPS because it accounts for...',
        options: [
          'Dividends already paid',
          'Shares that could be created from options and convertibles',
          'Inflation',
          'Exchange rate changes',
        ],
        answerIndex: 1,
        explanation:
          'Diluted EPS assumes potential new shares from employee options, warrants and convertibles.',
      },
      {
        question: 'EPS rises sharply while net profit stays flat. The most likely cause is...',
        options: [
          'A share buyback reducing the share count',
          'A sudden increase in company revenue only',
          'A change in the exchange rate alone',
          'Nothing - EPS cannot change without profit change',
        ],
        answerIndex: 0,
        explanation:
          'Buybacks reduce outstanding shares, so the same profit spread over fewer shares lifts EPS.',
      },
      {
        question: 'Why does EPS matter to the P/E ratio?',
        options: [
          'It is the denominator of P/E',
          'It is the numerator of P/E',
          'It replaces the share price',
          'It is unrelated to P/E',
        ],
        answerIndex: 0,
        explanation: 'P/E = price / EPS, so EPS directly determines how expensive a stock looks.',
      },
    ],
  },
  {
    slug: 'quiz-diversification',
    title: 'Quiz: Diversification',
    description: 'Eggs, baskets and concentration risk.',
    lessonSlug: 'diversification',
    passScore: 60,
    questions: [
      {
        question: 'What risk does diversification mainly reduce?',
        options: [
          'Market-wide risk that affects every stock',
          'Company-specific (unsystematic) risk',
          'Inflation risk entirely',
          'The risk of paying brokerage',
        ],
        answerIndex: 1,
        explanation:
          'Spreading across companies removes single-company risk; market risk still remains.',
      },
      {
        question: 'StockSmart flags a warning when one stock exceeds what share of invested capital?',
        options: ['10%', '25%', '50%', '90%'],
        answerIndex: 2,
        explanation:
          'The platform warns you when a single position takes more than 50% of invested capital.',
      },
      {
        question: 'Holding 6 stocks from 6 unrelated sectors is better than 6 stocks in one sector because...',
        options: [
          'Sector-specific bad news cannot hit all of them at once',
          'It guarantees profits',
          'It reduces brokerage to zero',
          'It removes all market risk',
        ],
        answerIndex: 0,
        explanation:
          'Different sectors respond differently to economic events, cushioning your portfolio.',
      },
      {
        question: 'Which of these is a sign of an over-diversified portfolio?',
        options: [
          'Owning one stock only',
          'Holding so many positions that changes in any one are meaningless',
          'Keeping 40% in cash',
          'Owning a mix of sectors',
        ],
        answerIndex: 1,
        explanation:
          'Excessive diversification adds complexity without extra benefit - you basically replicate an index.',
      },
    ],
  },
  {
    slug: 'quiz-portfolio-risk',
    title: 'Quiz: Portfolio Risk',
    description: 'Volatility, drawdown and reading risk honestly.',
    lessonSlug: 'portfolio-risk',
    passScore: 60,
    questions: [
      {
        question: 'What is a drawdown?',
        options: [
          'The fall from a portfolio peak to a later trough',
          'A dividend payment',
          'The amount of cash added monthly',
          'A rise in interest rates',
        ],
        answerIndex: 0,
        explanation: 'Drawdown measures peak-to-trough decline - a core risk metric.',
      },
      {
        question: 'Which of the following can diversification eliminate completely?',
        options: [
          'Company-specific risk',
          'Market-wide crashes',
          'Interest rate risk',
          'Inflation risk',
        ],
        answerIndex: 0,
        explanation:
          'Company-specific risk can be diversified away; broad market risk cannot be.',
      },
      {
        question: 'A good first step to managing portfolio risk is to...',
        options: [
          'Ignore positions until the end of the year',
          'Measure weights, sector exposure and worst-case loss you can tolerate',
          'Put everything into one high-conviction stock',
          'Borrow money to average down',
        ],
        answerIndex: 1,
        explanation: 'You cannot manage what you do not measure - start with exposure and tolerance.',
      },
      {
        question: 'Why keep some cash buffer in a portfolio?',
        options: [
          'It guarantees the best returns',
          'So you are never forced to sell at the worst moment and can act on opportunities',
          'To avoid paying any taxes ever',
          'Cash has no role in investing',
        ],
        answerIndex: 1,
        explanation:
          'A cash buffer prevents forced selling during crashes and preserves optionality.',
      },
    ],
  },
  {
    slug: 'quiz-investing-vs-trading',
    title: 'Quiz: Investing vs Trading',
    description: 'Know which discipline you are actually practising.',
    lessonSlug: 'investing-vs-trading',
    passScore: 60,
    questions: [
      {
        question: 'What best describes a long-term investor?',
        options: [
          'Buys businesses to benefit from multi-year growth and compounding',
          'Trades every hour for small price moves',
          'Only holds cash',
          'Guarantees returns to clients',
        ],
        answerIndex: 0,
        explanation:
          'Investors focus on fundamentals and compounding over years rather than short-term swings.',
      },
      {
        question: 'Why does frequent trading usually hurt returns?',
        options: [
          'Because exchanges ban frequent traders',
          'Brokerage, taxes and slippage accumulate on every round trip',
          'Because prices stop moving after many trades',
          'Because holding periods must be at least one year',
        ],
        answerIndex: 1,
        explanation: 'Costs compound against you: brokerage, STT and slippage reduce net returns.',
      },
      {
        question: 'Which is a shared requirement of both investing and trading?',
        options: ['No risk ever', 'A written plan and discipline', 'Daily leverage', 'Guaranteed stop losses'],
        answerIndex: 1,
        explanation: 'Both demand a defined strategy and the discipline to follow it through losses.',
      },
      {
        question: 'What is the safest way to learn trading skills?',
        options: [
          'Borrow money for your first trade',
          'Practise on a simulator with virtual money first',
          'Follow random tips on social media',
          'Ignore position sizing',
        ],
        answerIndex: 1,
        explanation:
          'Simulators like StockSmart let you build skill and discipline with zero financial risk.',
      },
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Demo accounts (development only)                                    */
/* ------------------------------------------------------------------ */

const demoUsers = [
  {
    name: 'Aarav Sharma',
    email: 'aarav@stocksmart.dev',
    password: 'password123',
    avatar: '',
    profile: {
      cash: 62400,
      holdings: [
        { symbol: 'RELIANCE', quantity: 12, averagePrice: 1355.4 },
        { symbol: 'HDFCBANK', quantity: 18, averagePrice: 1602.15 },
        { symbol: 'INFY', quantity: 14, averagePrice: 1580.6 },
        { symbol: 'TATAMOTORS', quantity: 20, averagePrice: 742.3 },
      ],
      watchlist: ['RELIANCE', 'TCS', 'ITC'],
    },
  },
  {
    name: 'Diya Patel',
    email: 'diya@stocksmart.dev',
    password: 'password123',
    avatar: '',
    profile: {
      cash: 41850,
      holdings: [
        { symbol: 'TCS', quantity: 6, averagePrice: 3710.0 },
        { symbol: 'BHARTIARTL', quantity: 15, averagePrice: 1490.75 },
        { symbol: 'SBIN', quantity: 35, averagePrice: 775.4 },
        { symbol: 'ITC', quantity: 45, averagePrice: 441.2 },
        { symbol: 'ICICIBANK', quantity: 22, averagePrice: 1188.9 },
      ],
      watchlist: ['TCS', 'BHARTIARTL'],
    },
  },
  {
    name: 'Rohan Verma',
    email: 'rohan@stocksmart.dev',
    password: 'password123',
    avatar: '',
    profile: {
      cash: 88200,
      holdings: [
        { symbol: 'WIPRO', quantity: 45, averagePrice: 305.8 },
        { symbol: 'INFY', quantity: 6, averagePrice: 1690.0 },
      ],
      watchlist: ['WIPRO', 'INFY', 'TATAMOTORS'],
    },
  },
];

module.exports = { stocks, lessons, quizzes, demoUsers, INITIAL_BALANCE };
