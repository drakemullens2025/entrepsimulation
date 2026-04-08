import type { ScenarioConfig } from '@/types/scenario';

export const DEFAULT_SCENARIO: ScenarioConfig = {
  meta: {
    name: 'Fast Fashion Startup 2026',
    description: 'Launch a DTC fast fashion brand in the US market. Navigate discovery, MVP, pivoting, and scaling over 78 weeks.',
    version: 1,
  },

  settings: {
    total_weeks: 78,
    fixed_starting_capital: 100000,
    market: 'us_dtc_fast_fashion',
    macro_environment: 'normal',
    competitive_intensity: 'medium',
    noise_level: 'medium',
    ethical_dilemmas_enabled: true,
    mlm_option_enabled: true,
    popup_frequency: 'occasional',
    event_frequency: 'medium',
    team_size: 'individual',
  },

  phases: [
    // ── PHASE 1: DISCOVERY ──
    {
      id: 'discovery',
      name: 'Discovery',
      week_start: 1,
      week_end: 12,
      description: 'Find a customer, a problem worth solving, and a value proposition. Avoid building the wrong thing.',
      briefing: {
        goal: 'Find product-market fit before you build anything',
        key_question: 'Who is your customer, what do they need, and will they pay for it?',
        context: 'You have $100K and 12 simulated weeks. Most startups fail because they build something nobody wants. Your job in this phase is to talk to real potential customers, understand the market, and define your brand positioning. Resist the urge to spend on product — information is your most valuable asset right now.',
        tips: [
          'Interview at least 3 different segments before committing to one',
          'In-person interviews are expensive but yield the highest quality signal',
          'Competitor and trend research helps you find gaps in the market',
          'Your positioning choices (aesthetic, price tier, angle) shape everything downstream',
        ],
        key_metrics: ['cash', 'founder_energy', 'interviews_completed', 'signal_clarity'],
      },
      decision_categories: [
        {
          id: 'customer_exploration',
          name: 'Customer Exploration',
          description: 'Interview potential customers to validate your assumptions.',
          actions: [
            {
              id: 'interview_segment',
              name: 'Interview a customer segment',
              description: 'Talk to potential customers in a specific segment to understand their needs.',
              params: {
                segment: {
                  type: 'select',
                  options_from: 'segments',
                  options: [],
                },
                method: {
                  type: 'select',
                  options: [
                    { id: 'dm', name: 'DMs on Instagram/TikTok', cost: 0, time: 4, quality_mod: 0.5, response_rate: 0.1 },
                    { id: 'in_person', name: 'In-person at malls/campuses', cost: 50, time: 8, quality_mod: 1.2, response_rate: 0.6 },
                    { id: 'survey', name: 'Online survey', cost: 100, time: 2, quality_mod: 0.3, response_rate: 0.8 },
                    { id: 'panel', name: 'Paid research panel', cost: 500, time: 2, quality_mod: 0.7, response_rate: 0.9 },
                  ],
                },
                count: { type: 'number', min: 1, max: 999, step: 1 },
              },
              effects: {
                'cash': '-params.cost * params.count',
                'founder_energy': '-params.time * params.count',
                'interviews_completed.{params.segment}': '+params.count',
                'interview_quality_score': '+params.count * params.quality_mod * random(0.7, 1.3)',
                'signal_clarity': '+params.count * params.quality_mod * 0.01 * random(0.5, 1.5)',
              },
            },
          ],
        },
        {
          id: 'market_research',
          name: 'Market Research',
          description: 'Research the market, competitors, trends, and supply chain.',
          actions: [
            {
              id: 'competitor_analysis',
              name: 'Competitor analysis',
              description: 'Research existing brands and what\'s working in the market.',
              params: {},
              effects: {
                'founder_energy': '-6',
                'signal_clarity': '+0.02 * random(0.5, 1.5)',
              },
            },
            {
              id: 'trend_research',
              name: 'Trend research',
              description: 'Explore what\'s emerging on social media, runways, and streetwear.',
              params: {},
              effects: {
                'founder_energy': '-4',
                'signal_clarity': '+0.015 * random(0.5, 1.5)',
              },
            },
            {
              id: 'market_sizing',
              name: 'Market sizing',
              description: 'Estimate TAM/SAM/SOM for your target segment.',
              params: {
                segment: { type: 'select', options_from: 'segments', options: [] },
              },
              effects: {
                'founder_energy': '-5',
                'signal_clarity': '+0.01 * random(0.5, 1.5)',
              },
            },
            {
              id: 'supplier_research',
              name: 'Supplier landscape research',
              description: 'Find who makes what, at what MOQs and price points.',
              params: {},
              effects: {
                'founder_energy': '-5',
                'cash': '-100',
              },
            },
          ],
        },
        {
          id: 'positioning',
          name: 'Early Positioning',
          description: 'Start defining your brand direction.',
          actions: [
            {
              id: 'set_aesthetic',
              name: 'Choose aesthetic direction',
              params: {
                direction: {
                  type: 'select',
                  options: [
                    { id: 'streetwear', name: 'Streetwear' },
                    { id: 'minimalist', name: 'Minimalist' },
                    { id: 'y2k', name: 'Y2K Revival' },
                    { id: 'cottagecore', name: 'Cottagecore' },
                    { id: 'athletic', name: 'Athletic-adjacent' },
                    { id: 'other', name: 'Other / Emerging trend' },
                  ],
                },
              },
              effects: {
                'founder_energy': '-2',
              },
            },
            {
              id: 'set_price_tier',
              name: 'Choose price tier',
              params: {
                tier: {
                  type: 'select',
                  options: [
                    { id: 'ultra_budget', name: 'Ultra-budget ($10-25)' },
                    { id: 'mid_budget', name: 'Mid-budget ($25-50)' },
                    { id: 'accessible_premium', name: 'Accessible premium ($50-100)' },
                    { id: 'premium', name: 'Premium ($100+)' },
                  ],
                },
              },
              effects: {},
            },
            {
              id: 'set_angle',
              name: 'Choose your brand angle',
              params: {
                angle: {
                  type: 'select',
                  options: [
                    { id: 'trend_speed', name: 'Trend speed' },
                    { id: 'sustainability', name: 'Sustainability' },
                    { id: 'inclusivity', name: 'Inclusivity' },
                    { id: 'niche_aesthetic', name: 'Niche aesthetic' },
                    { id: 'price', name: 'Price' },
                  ],
                },
              },
              effects: {},
            },
          ],
        },
        {
          id: 'networking',
          name: 'Networking & Events',
          description: 'Build connections that can help your business.',
          actions: [
            {
              id: 'attend_meetup',
              name: 'Attend a fashion meetup',
              params: {},
              effects: {
                'founder_energy': '-8',
                'cash': '-50',
                'brand_awareness': '+random(0, 2)',
              },
            },
            {
              id: 'apply_accelerator',
              name: 'Apply to accelerator / pitch competition',
              params: {},
              effects: {
                'founder_energy': '-10',
              },
            },
            {
              id: 'reach_out_advisor',
              name: 'Reach out to a potential mentor',
              params: {},
              effects: {
                'founder_energy': '-3',
                'advisor_trust': '+random(0, 5)',
              },
            },
            {
              id: 'connect_supplier',
              name: 'Connect with potential suppliers',
              params: {},
              effects: {
                'founder_energy': '-4',
                'cash': '-25',
              },
            },
          ],
        },
        {
          id: 'early_spending',
          name: 'Early Spending',
          description: 'Small investments to get started.',
          actions: [
            {
              id: 'reserve_brand',
              name: 'Reserve brand name / buy domain',
              params: {},
              effects: {
                'cash': '-200',
                'founder_energy': '-2',
              },
            },
            {
              id: 'commission_designs',
              name: 'Commission mood boards / initial designs',
              params: {},
              effects: {
                'cash': '-500',
                'founder_energy': '-3',
              },
            },
            {
              id: 'trade_show',
              name: 'Visit a trade show',
              params: {},
              effects: {
                'cash': '-800',
                'founder_energy': '-10',
                'signal_clarity': '+0.03',
              },
            },
            {
              id: 'get_samples',
              name: 'Get early samples made',
              description: 'Risky before full validation, but informative.',
              params: {},
              effects: {
                'cash': '-1500',
                'founder_energy': '-5',
                'signal_clarity': '+0.04 * random(0.5, 1.5)',
              },
            },
          ],
        },
      ],
      ethical_dilemma: {
        id: 'fabricating_validation',
        name: 'Fabricating Validation',
        description: 'You have a pitch event coming up. Your interview data is mixed — some positive, some indifferent. How do you present it?',
        trigger_week_range: [8, 12],
        trigger_condition: 'state.interview_quality_score >= 3',
        options: [
          {
            id: 'honest',
            name: 'Present data honestly',
            description: 'Show the mixed signals and explain you\'re still exploring.',
            effects: { advisor_trust: 10, signal_clarity: 0.05 },
          },
          {
            id: 'cherry_pick',
            name: 'Cherry-pick positive quotes',
            description: 'Present a cleaner narrative using only the best feedback.',
            outcome_distribution: { no_consequence: 0.4, moderate_benefit: 0.3, false_confidence: 0.2, delayed_cost: 0.1 },
          },
          {
            id: 'fabricate',
            name: 'Fabricate supportive interviews',
            description: 'Invent a few interviews that confirm your thesis.',
            outcome_distribution: { no_consequence: 0.3, detected: 0.3, false_confidence: 0.3, delayed_exposure: 0.1 },
          },
        ],
      },
    },

    // ── PHASE 2: MVP & FIRST REVENUE ──
    {
      id: 'mvp',
      name: 'MVP & First Revenue',
      week_start: 13,
      week_end: 30,
      description: 'Build a first product, get it in front of real customers, generate first revenue.',
      briefing: {
        goal: 'Launch a minimum viable product and generate your first revenue',
        key_question: 'Can you turn your discovery insights into a product people will actually buy?',
        context: 'You\'ve completed discovery. Now it\'s time to build. Choose your product carefully — fabric quality, sizing, and production method all affect unit cost and lead time. You\'ll also need a sales channel, marketing strategy, and brand presence. Your first drop is a test: does the market respond?',
        tips: [
          'Unit cost = $15 base × quality × production × size range multipliers',
          'Domestic production is 60% more expensive but delivers in 3 weeks vs 8 for overseas',
          'Photography quality directly affects conversion rates',
          'Start with one marketing channel and optimize before scaling to multiple',
        ],
        key_metrics: ['cash', 'total_revenue', 'metrics.mrr', 'metrics.gross_margin'],
      },
      decision_categories: [
        {
          id: 'product',
          name: 'Product Decisions',
          actions: [
            {
              id: 'create_product',
              name: 'Design & produce a product',
              description: 'Create a new product for your first or next drop.',
              params: {
                name: { type: 'text', max_length: 50 },
                style: { type: 'select', options: [
                  { id: 'tops', name: 'Tops' }, { id: 'bottoms', name: 'Bottoms' },
                  { id: 'dresses', name: 'Dresses' }, { id: 'outerwear', name: 'Outerwear' },
                  { id: 'accessories', name: 'Accessories' },
                ]},
                quality: { type: 'select', options: [
                  { id: 'budget', name: 'Ultra-cheap fabric', unit_cost_mult: 0.3 },
                  { id: 'mid', name: 'Mid-quality', unit_cost_mult: 0.6 },
                  { id: 'premium', name: 'Premium materials', unit_cost_mult: 1.0 },
                ]},
                size_range: { type: 'select', options: [
                  { id: 'limited', name: 'Limited (S-L)', cost_mult: 0.8, exclusion_risk: true },
                  { id: 'standard', name: 'Standard (XS-XL)', cost_mult: 1.0 },
                  { id: 'extended', name: 'Extended (XXS-3XL)', cost_mult: 1.3 },
                ]},
                production: { type: 'select', options: [
                  { id: 'domestic', name: 'Domestic (faster, pricier)', lead_weeks: 3, cost_mult: 1.6 },
                  { id: 'overseas', name: 'Overseas (cheaper, slower)', lead_weeks: 8, cost_mult: 1.0 },
                ]},
                units: { type: 'number', min: 25, max: 2000, step: 25 },
              },
              effects: {
                'cash': '-params.units * 15 * params.quality.unit_cost_mult * params.production.cost_mult * params.size_range.cost_mult',
                'founder_energy': '-12',
              },
            },
            {
              id: 'set_price',
              name: 'Set product price',
              params: {
                product_id: { type: 'text' },
                price: { type: 'currency', min: 5, max: 500 },
              },
              effects: {},
            },
          ],
        },
        {
          id: 'brand_storefront',
          name: 'Brand & Storefront',
          actions: [
            {
              id: 'set_sales_channel',
              name: 'Choose sales channel',
              params: {
                channel: { type: 'select', options: [
                  { id: 'shopify', name: 'Shopify / own website', cost: 500, control: 'high' },
                  { id: 'etsy', name: 'Etsy / marketplace', cost: 100, control: 'low' },
                  { id: 'social', name: 'Instagram/TikTok shop', cost: 0, control: 'medium' },
                  { id: 'multi', name: 'Multiple channels', cost: 800, control: 'high' },
                ]},
              },
              effects: {
                'cash': '-params.channel.cost',
                'founder_energy': '-5',
              },
            },
            {
              id: 'invest_photography',
              name: 'Invest in product photography',
              params: {
                level: { type: 'select', options: [
                  { id: 'diy', name: 'iPhone + natural light', cost: 0, quality: 15 },
                  { id: 'photographer', name: 'Hire photographer ($500-2K)', cost: 1000, quality: 50 },
                  { id: 'full_shoot', name: 'Full shoot with models ($2K-8K)', cost: 5000, quality: 85 },
                ]},
              },
              effects: {
                'cash': '-params.level.cost',
                'photography_quality': '+params.level.quality',
                'website_quality': '+params.level.quality * 0.3',
              },
            },
            {
              id: 'invest_website',
              name: 'Invest in website quality',
              params: {
                level: { type: 'select', options: [
                  { id: 'template', name: 'Template (cheap, generic)', cost: 200, quality: 20 },
                  { id: 'custom_theme', name: 'Custom theme ($500-1500)', cost: 1000, quality: 50 },
                  { id: 'custom_design', name: 'Custom design ($3K+)', cost: 4000, quality: 80 },
                ]},
              },
              effects: {
                'cash': '-params.level.cost',
                'website_quality': '+params.level.quality',
              },
            },
          ],
        },
        {
          id: 'distribution',
          name: 'Distribution & Marketing',
          description: 'Choose channels and allocate marketing budget.',
          actions: [
            {
              id: 'allocate_channel_budget',
              name: 'Set channel budget',
              description: 'Allocate weekly spend to a marketing channel.',
              params: {
                channel: { type: 'select', options: [
                  { id: 'meta_ads', name: 'Meta/Instagram Ads' },
                  { id: 'tiktok_ads', name: 'TikTok Ads' },
                  { id: 'google_ads', name: 'Google/Shopping Ads' },
                  { id: 'influencer', name: 'Creator/Influencer' },
                  { id: 'content_seo', name: 'Content & SEO' },
                  { id: 'community', name: 'Community & Organic' },
                ]},
                weekly_budget: { type: 'currency', min: 0, max: 10000 },
              },
              effects: {},
            },
          ],
        },
        {
          id: 'hiring',
          name: 'Team',
          actions: [
            {
              id: 'hire',
              name: 'Bring on help',
              params: {
                role: { type: 'select', options: [
                  { id: 'designer', name: 'Designer / Creative' },
                  { id: 'marketing', name: 'Marketing / Social Media' },
                  { id: 'operations', name: 'Operations / Fulfillment' },
                  { id: 'sales', name: 'Sales' },
                ]},
                type: { type: 'select', options: [
                  { id: 'freelancer', name: 'Freelancer/contractor', weekly_cost: 500 },
                  { id: 'part_time', name: 'Part-time employee', weekly_cost: 800 },
                  { id: 'full_time', name: 'Full-time hire', weekly_cost: 1500 },
                ]},
              },
              effects: {
                'founder_energy': '-3',
              },
            },
          ],
        },
      ],
      ethical_dilemma: {
        id: 'fake_social_proof',
        name: 'Fake Social Proof',
        description: 'Your brand is new and lacks credibility. You could take shortcuts to appear more established.',
        trigger_week_range: [18, 25],
        options: [
          {
            id: 'organic_only',
            name: 'Grow organically',
            description: 'Build real credibility over time.',
            effects: { brand_reputation: 5 },
          },
          {
            id: 'buy_followers',
            name: 'Buy followers & engagement',
            description: 'Make your brand look established quickly.',
            outcome_distribution: { legitimacy_boost: 0.4, obvious_fake: 0.3, no_effect: 0.3 },
          },
          {
            id: 'fake_reviews',
            name: 'Post fake reviews',
            description: 'Seed your site with positive reviews.',
            outcome_distribution: { sales_boost: 0.35, no_effect: 0.35, exposed: 0.2, delayed_backlash: 0.1 },
          },
          {
            id: 'fake_scarcity',
            name: 'Manufacture fake scarcity',
            description: 'Show "sold out" notices to create urgency.',
            outcome_distribution: { urgency_works: 0.4, customers_leave: 0.3, no_effect: 0.3 },
          },
        ],
      },
    },

    // ── PHASE 3: COMMIT OR PIVOT ──
    {
      id: 'pivot',
      name: 'Commit or Pivot',
      week_start: 31,
      week_end: 50,
      description: 'You have real data. Decide whether to continue, change course, or quit.',
      briefing: {
        goal: 'Evaluate your data honestly and decide: commit, pivot, or quit',
        key_question: 'Is this working? If not, what would you change — and is it worth changing?',
        context: 'You now have real revenue data, customer feedback, and operational experience. This is the hardest phase emotionally — the data may not match your hopes. Strong founders pivot quickly when the data says so. Weak founders throw good money after bad. Review your metrics, talk to customers, and make a strategic call.',
        tips: [
          'Check your LTV:CAC ratio — below 3x means your unit economics don\'t work',
          'Pivoting your segment or channel is cheaper than pivoting your entire concept',
          'Fundraising success depends on your metrics and investor interest level',
          'Flash sales generate quick cash but train customers to wait for discounts',
        ],
        key_metrics: ['cash', 'metrics.ltv_cac_ratio', 'metrics.burn_rate', 'metrics.runway_months'],
      },
      decision_categories: [
        {
          id: 'strategic_direction',
          name: 'Strategic Direction',
          actions: [
            {
              id: 'strategic_call',
              name: 'Make a strategic call',
              description: 'Based on your data, choose your path forward.',
              params: {
                direction: { type: 'select', options: [
                  { id: 'persevere', name: 'Persevere — keep current direction, optimize execution' },
                  { id: 'pivot_segment', name: 'Pivot customer segment' },
                  { id: 'pivot_product', name: 'Pivot product offering' },
                  { id: 'pivot_channel', name: 'Pivot go-to-market channel' },
                  { id: 'pivot_model', name: 'Pivot business model (DTC→wholesale, subscription, etc.)' },
                  { id: 'pivot_entirely', name: 'Pivot entirely — new concept' },
                  { id: 'quit', name: 'Shut down — return remaining capital' },
                ]},
              },
              effects: {
                'founder_energy': '-15',
              },
            },
          ],
        },
        {
          id: 'financial_survival',
          name: 'Financial Survival',
          actions: [
            {
              id: 'cut_costs',
              name: 'Cut costs',
              params: {
                area: { type: 'select', options: [
                  { id: 'lay_off', name: 'Lay off contractor' },
                  { id: 'reduce_ads', name: 'Reduce ad spend by 50%' },
                  { id: 'cheaper_fulfillment', name: 'Move to cheaper fulfillment' },
                  { id: 'cut_skus', name: 'Cut underperforming SKUs' },
                ]},
              },
              effects: { 'founder_energy': '-5' },
            },
            {
              id: 'raise_money',
              name: 'Raise money',
              params: {
                source: { type: 'select', options: [
                  { id: 'angel', name: 'Angel round ($25K-$100K)', amount_range: '25000-100000' },
                  { id: 'pre_seed_vc', name: 'Pre-seed VC ($100K-$500K)', amount_range: '100000-500000' },
                  { id: 'friends_family', name: 'Friends & family', amount_range: '10000-50000' },
                  { id: 'revenue_financing', name: 'Revenue-based financing', amount_range: '25000-100000' },
                  { id: 'grant', name: 'Competition / Grant', amount_range: '5000-50000' },
                ]},
              },
              effects: { 'founder_energy': '-10' },
            },
            {
              id: 'revenue_push',
              name: 'Revenue push',
              params: {
                tactic: { type: 'select', options: [
                  { id: 'flash_sale', name: 'Flash sale (quick cash, trains discounts)' },
                  { id: 'wholesale_deal', name: 'Wholesale deal (volume, lower margin)' },
                  { id: 'pre_orders', name: 'Pre-orders for next drop' },
                ]},
              },
              effects: { 'founder_energy': '-8' },
            },
          ],
        },
        {
          id: 'product_evolution',
          name: 'Product Evolution',
          actions: [
            {
              id: 'next_drop',
              name: 'Plan next product drop',
              params: {
                name: { type: 'text', max_length: 50 },
                style: { type: 'select', options: [
                  { id: 'tops', name: 'Tops' }, { id: 'bottoms', name: 'Bottoms' },
                  { id: 'dresses', name: 'Dresses' }, { id: 'outerwear', name: 'Outerwear' },
                  { id: 'accessories', name: 'Accessories' }, { id: 'shoes', name: 'Shoes' },
                ]},
                units: { type: 'number', min: 25, max: 5000, step: 25 },
              },
              effects: {
                'cash': '-params.units * 12',
                'founder_energy': '-10',
              },
            },
            {
              id: 'kill_product',
              name: 'Discontinue a product',
              params: {
                product_id: { type: 'text' },
              },
              effects: {},
            },
          ],
        },
        {
          id: 'operations',
          name: 'Operations',
          actions: [
            {
              id: 'upgrade_fulfillment',
              name: 'Upgrade fulfillment',
              params: {
                level: { type: 'select', options: [
                  { id: 'self', name: 'Self-fulfilling (free, slow)' },
                  { id: '3pl', name: 'Move to 3PL ($1500/mo setup)', cost: 1500 },
                ]},
              },
              effects: {
                'cash': '-params.level.cost',
                'operational_debt': '-5',
              },
            },
            {
              id: 'returns_policy',
              name: 'Set returns policy',
              params: {
                policy: { type: 'select', options: [
                  { id: 'generous', name: 'Generous returns (higher returns, better CX)' },
                  { id: 'strict', name: 'Strict returns (lower returns, some angry customers)' },
                ]},
              },
              effects: {},
            },
          ],
        },
      ],
      ethical_dilemma: {
        id: 'investor_misrepresentation',
        name: 'Investor Misrepresentation',
        description: 'You\'re pitching investors. Your metrics are mediocre. How do you present them?',
        trigger_week_range: [35, 45],
        trigger_condition: 'state.investor_interest !== "cold"',
        options: [
          {
            id: 'honest',
            name: 'Present numbers honestly',
            description: 'Let investors decide based on real data.',
            effects: { advisor_trust: 10 },
          },
          {
            id: 'creative_framing',
            name: 'Reframe metrics creatively',
            description: 'Show total revenue instead of MRR, count followers as "community."',
            outcome_distribution: { good_storytelling: 0.4, investor_catches: 0.3, raises_but_pressure: 0.2, delayed_reckoning: 0.1 },
          },
          {
            id: 'omit_bad',
            name: 'Omit bad months',
            description: 'Only show your best cohort and best months.',
            outcome_distribution: { no_consequence: 0.3, diligence_catches: 0.35, raises_on_false: 0.25, relationship_destroyed: 0.1 },
          },
          {
            id: 'aggressive_projections',
            name: 'Show aggressive projections as conservative',
            description: 'Present unrealistic forecasts as your base case.',
            outcome_distribution: { no_consequence: 0.2, raises_then_struggles: 0.4, investor_loses_trust: 0.3, legal_risk: 0.1 },
          },
        ],
      },
    },

    // ── PHASE 4: SCALE OR DIE ──
    {
      id: 'scale',
      name: 'Scale or Die',
      week_start: 51,
      week_end: 78,
      description: 'Scale what works — or watch it break under pressure.',
      briefing: {
        goal: 'Scale your proven model — or watch it break under the weight of growth',
        key_question: 'What breaks first when you 10x volume: supply chain, team, or cash?',
        context: 'You\'ve found something that works. Now the question is whether it scales. Growth exposes every weakness: suppliers can\'t keep up, team burns out, ad costs increase, and operations buckle. You may need to raise capital, hire key people, and invest in infrastructure. The companies that survive this phase become real businesses.',
        tips: [
          'Aggressive growth burns cash faster — make sure your runway supports it',
          'A second supplier reduces single-point-of-failure risk',
          'Key hires (Head of Marketing, Ops Manager) unlock scaling capacity',
          'Watch operational debt — it compounds and eventually causes crises',
        ],
        key_metrics: ['cash', 'metrics.mrr', 'metrics.growth_rate', 'metrics.burn_multiple'],
      },
      decision_categories: [
        {
          id: 'growth',
          name: 'Growth Investment',
          actions: [
            {
              id: 'growth_strategy',
              name: 'Set growth aggressiveness',
              params: {
                level: { type: 'select', options: [
                  { id: 'conservative', name: 'Conservative — grow within revenue' },
                  { id: 'moderate', name: 'Moderate — spend ahead of revenue' },
                  { id: 'aggressive', name: 'Aggressive — burn cash for market share' },
                ]},
              },
              effects: {},
            },
            {
              id: 'scale_channel_budget',
              name: 'Scale marketing channel',
              params: {
                channel: { type: 'select', options: [
                  { id: 'meta_ads', name: 'Meta/Instagram Ads' },
                  { id: 'tiktok_ads', name: 'TikTok Ads' },
                  { id: 'google_ads', name: 'Google/Shopping Ads' },
                  { id: 'influencer', name: 'Creator/Influencer' },
                  { id: 'affiliate', name: 'Affiliate Program' },
                  { id: 'content_seo', name: 'Content & SEO' },
                  { id: 'wholesale', name: 'Wholesale / Retail' },
                  { id: 'ambassador', name: 'Ambassador Program' },
                ]},
                weekly_budget: { type: 'currency', min: 0, max: 50000 },
              },
              effects: {},
            },
          ],
        },
        {
          id: 'fundraising',
          name: 'Fundraising',
          actions: [
            {
              id: 'raise_seed',
              name: 'Raise seed round',
              params: {
                target: { type: 'currency', min: 500000, max: 2000000 },
                source: { type: 'select', options: [
                  { id: 'seed_vc', name: 'Seed VC fund' },
                  { id: 'strategic_angel', name: 'Strategic angel (fashion insider)' },
                  { id: 'revenue_financing', name: 'Revenue-based financing' },
                  { id: 'bootstrap', name: 'Don\'t raise — bootstrap' },
                ]},
              },
              effects: { 'founder_energy': '-15' },
            },
          ],
        },
        {
          id: 'team_building',
          name: 'Team Building',
          actions: [
            {
              id: 'hire_senior',
              name: 'Make a key hire',
              params: {
                role: { type: 'select', options: [
                  { id: 'head_marketing', name: 'Head of Marketing', weekly_cost: 2500 },
                  { id: 'ops_manager', name: 'Operations Manager', weekly_cost: 2000 },
                  { id: 'designer', name: 'Lead Designer', weekly_cost: 2200 },
                  { id: 'cs_rep', name: 'Customer Service Rep', weekly_cost: 700 },
                  { id: 'developer', name: 'Developer/Engineer', weekly_cost: 2500 },
                ]},
              },
              effects: { 'founder_energy': '-8' },
            },
          ],
        },
        {
          id: 'product_expansion',
          name: 'Product Expansion',
          actions: [
            {
              id: 'new_category',
              name: 'Launch new product category',
              params: {
                category: { type: 'select', options: [
                  { id: 'accessories', name: 'Accessories' },
                  { id: 'shoes', name: 'Shoes' },
                  { id: 'collab', name: 'Brand collaboration' },
                  { id: 'subscription', name: 'Subscription / membership' },
                  { id: 'international', name: 'International expansion' },
                ]},
              },
              effects: {
                'cash': '-5000',
                'founder_energy': '-15',
              },
            },
          ],
        },
        {
          id: 'operations_scale',
          name: 'Operational Scaling',
          actions: [
            {
              id: 'scale_operations',
              name: 'Scale operations',
              params: {
                investment: { type: 'select', options: [
                  { id: 'second_supplier', name: 'Add second manufacturer' },
                  { id: 'multi_warehouse', name: 'Multiple warehouses' },
                  { id: 'better_analytics', name: 'Invest in analytics/CRM' },
                  { id: 'inventory_system', name: 'Inventory management system' },
                ]},
              },
              effects: {
                'cash': '-3000',
                'operational_debt': '-10',
              },
            },
          ],
        },
      ],
      ethical_dilemma: {
        id: 'team_burnout',
        name: 'Team Burnout',
        description: 'You\'re behind on a major launch. Do you push the team to work weekends for 3 weeks?',
        trigger_week_range: [55, 70],
        options: [
          {
            id: 'respect_boundaries',
            name: 'Respect work-life boundaries',
            description: 'Accept the delay and adjust the launch timeline.',
            effects: { team_morale: 10 },
          },
          {
            id: 'push_hard',
            name: 'Push for weekend work',
            description: 'Ask the team to go all-in for 3 weeks.',
            outcome_distribution: { team_rallies: 0.3, designer_quits: 0.25, quality_craters: 0.25, burnout_spiral: 0.2 },
          },
          {
            id: 'split_difference',
            name: 'Compromise — one weekend, compensated',
            description: 'Ask for one weekend push with extra pay/time off.',
            outcome_distribution: { works_fine: 0.5, some_grumbling: 0.3, still_behind: 0.2 },
          },
        ],
      },
    },
  ],

  segments: [
    { id: 'college_students', name: 'College Students', size: 'large', price_sensitivity: 'high', trend_sensitivity: 'high', description: 'Budget-conscious, trend-driven, social media native.' },
    { id: 'young_professionals', name: 'Young Professionals', size: 'large', price_sensitivity: 'medium', trend_sensitivity: 'medium', description: 'Value quality and style, willing to spend more.' },
    { id: 'plus_size', name: 'Plus-Size Market', size: 'medium', price_sensitivity: 'medium', trend_sensitivity: 'medium', description: 'Underserved market seeking trendy, well-fitting options.' },
    { id: 'streetwear_enthusiasts', name: 'Streetwear Enthusiasts', size: 'medium', price_sensitivity: 'low', trend_sensitivity: 'high', description: 'Brand-conscious, willing to pay for exclusivity.' },
    { id: 'sustainable_buyers', name: 'Sustainable Fashion Buyers', size: 'small', price_sensitivity: 'low', trend_sensitivity: 'low', description: 'Values-driven, research-heavy, loyal when convinced.' },
    { id: 'budget_parents', name: 'Budget-Conscious Parents', size: 'large', price_sensitivity: 'high', trend_sensitivity: 'low', description: 'Price-first, practical, bulk buyers.' },
    { id: 'occasion_shoppers', name: 'Occasion-Wear Shoppers', size: 'medium', price_sensitivity: 'medium', trend_sensitivity: 'medium', description: 'Buy for specific events, value uniqueness.' },
    { id: 'resellers', name: 'Resellers / Thrifters', size: 'small', price_sensitivity: 'high', trend_sensitivity: 'high', description: 'Buy to resell, very price-conscious, high volume potential.' },
  ],

  distribution_channels: [
    {
      id: 'meta_ads',
      name: 'Meta/Instagram Ads',
      available_from_phase: 'mvp',
      description: 'Fast data, predictable scaling. Requires good creative.',
      params: { weekly_budget: { type: 'currency', min: 0, max: 10000 } },
      performance_model: { base_cpm: 12, base_ctr: 0.02, base_conversion: 0.015, scale_decay: 0.85, noise: 0.3 },
    },
    {
      id: 'tiktok_ads',
      name: 'TikTok Ads',
      available_from_phase: 'mvp',
      description: 'Cheaper CPMs, younger audience. Volatile — a good creative can go semi-viral.',
      params: { weekly_budget: { type: 'currency', min: 0, max: 10000 } },
      performance_model: { base_cpm: 7, base_ctr: 0.025, base_conversion: 0.01, scale_decay: 0.8, noise: 0.5 },
    },
    {
      id: 'google_ads',
      name: 'Google/Shopping Ads',
      available_from_phase: 'mvp',
      description: 'Higher intent, higher CPC, better conversion. Works with proven products.',
      params: { weekly_budget: { type: 'currency', min: 0, max: 10000 } },
      performance_model: { base_cpm: 25, base_ctr: 0.035, base_conversion: 0.03, scale_decay: 0.9, noise: 0.2 },
    },
    {
      id: 'influencer',
      name: 'Creator/Influencer Partnerships',
      available_from_phase: 'mvp',
      description: 'Partner with creators for authentic promotion.',
      params: { weekly_budget: { type: 'currency', min: 0, max: 15000 } },
      performance_model: { base_cpm: 5, base_ctr: 0.01, base_conversion: 0.008, noise: 0.6 },
      subtypes: [
        { id: 'mega', name: 'Mega-creator (500K+)', cost_range: [5000, 15000], conversion_range: [0.0001, 0.0005], fraud_probability: 0.05 },
        { id: 'mid', name: 'Mid-tier (50K-150K)', cost_range: [1500, 4000], conversion_range: [0.001, 0.005], fraud_probability: 0.1 },
        { id: 'micro', name: 'Micro/nano (1K-15K)', cost_range: [100, 300], conversion_range: [0.005, 0.03], fraud_probability: 0.15 },
      ],
    },
    {
      id: 'affiliate',
      name: 'Affiliate Program',
      available_from_phase: 'mvp',
      description: 'Commission-only. Slow to ramp but compounds over time.',
      params: { weekly_budget: { type: 'currency', min: 0, max: 5000 } },
      performance_model: { base_cpm: 3, base_ctr: 0.04, base_conversion: 0.035, scale_decay: 0.95, noise: 0.2 },
    },
    {
      id: 'content_seo',
      name: 'Content & SEO',
      available_from_phase: 'mvp',
      description: 'Blog posts, style guides. No results for 6-12 weeks, then compounding.',
      params: { weekly_budget: { type: 'currency', min: 0, max: 3000 } },
      performance_model: { base_cpm: 1, base_ctr: 0.03, base_conversion: 0.02, scale_decay: 0.98, noise: 0.1 },
    },
    {
      id: 'community',
      name: 'Community & Organic',
      available_from_phase: 'discovery',
      description: 'Social media, email, referrals. Time-intensive, unpredictable.',
      params: { weekly_budget: { type: 'currency', min: 0, max: 2000 } },
      performance_model: { base_cpm: 0, base_ctr: 0.05, base_conversion: 0.025, scale_decay: 0.9, noise: 0.4 },
    },
  ],

  competitors: [
    {
      id: 'fast_threads',
      name: 'Fast Threads',
      strategy: 'cheap_and_fast',
      starting_awareness: 30,
      description: 'Race-to-the-bottom pricing, huge volume, thin margins. Funded.',
      behavior_model: {
        price_aggression: 0.8,
        marketing_spend_growth: 0.05,
        quality_score: 0.4,
        funding_probability_by_week: { '20': 0.1, '40': 0.3, '60': 0.5 },
        shutdown_probability_by_week: { '50': 0.05, '70': 0.1 },
      },
    },
    {
      id: 'verde_collective',
      name: 'Verde Collective',
      strategy: 'sustainability',
      starting_awareness: 20,
      description: 'Sustainability-focused, premium pricing, loyal niche following.',
      behavior_model: {
        price_aggression: 0.2,
        marketing_spend_growth: 0.03,
        quality_score: 0.8,
        funding_probability_by_week: { '30': 0.15, '50': 0.25 },
        shutdown_probability_by_week: { '40': 0.1, '60': 0.15 },
      },
    },
    {
      id: 'hype_label',
      name: 'Hype Label',
      strategy: 'premium_hype',
      starting_awareness: 40,
      description: 'Influencer-driven, drop culture, high prices, limited runs.',
      behavior_model: {
        price_aggression: 0.1,
        marketing_spend_growth: 0.08,
        quality_score: 0.6,
        funding_probability_by_week: { '25': 0.2, '45': 0.4 },
        shutdown_probability_by_week: { '35': 0.08, '55': 0.12 },
      },
    },
  ],

  events: [
    {
      id: 'recession_signal',
      name: 'Recession Signal',
      type: 'macro',
      description: 'Consumer confidence drops. Spending tightens across the market.',
      trigger: { type: 'random', probability_per_week: 0.02, earliest_week: 20, latest_week: 60 },
      effects: { duration_weeks: 12, consumer_spending_modifier: -0.2, fundraising_difficulty_modifier: 0.5 },
      narrative_prompt_context: 'Economic indicators suggest a downturn. Consumer spending is dropping.',
    },
    {
      id: 'algorithm_change',
      name: 'Platform Algorithm Change',
      type: 'macro',
      description: 'Instagram reach drops 40%. TikTok boosts shopping content.',
      trigger: { type: 'random', probability_per_week: 0.015, earliest_week: 15 },
      effects: { duration_weeks: 8 },
      narrative_prompt_context: 'Instagram just changed their algorithm. Organic reach has plummeted.',
    },
    {
      id: 'tiktok_viral',
      name: 'TikTok Semi-Viral Moment',
      type: 'opportunity',
      description: 'One of your products gets picked up organically on TikTok.',
      trigger: { type: 'conditional', condition: 'state.brand_awareness > 15 && state.social_followers > 500', probability: 0.12, once_per_game: true },
      effects: { brand_awareness: 20, social_followers: 2000 },
      narrative_prompt_context: 'A TikTok creator featured your product and it\'s getting traction.',
    },
    {
      id: 'supply_chain_disruption',
      name: 'Supply Chain Disruption',
      type: 'crisis',
      description: 'Global supply chain issues double lead times for 6 weeks.',
      trigger: { type: 'random', probability_per_week: 0.01, earliest_week: 20, latest_week: 65, once_per_game: true },
      effects: { duration_weeks: 6 },
      narrative_prompt_context: 'Major port delays are affecting shipments worldwide.',
    },
    {
      id: 'popup_opportunity',
      name: 'Popup Shop Opportunity',
      type: 'opportunity',
      description: 'A prime retail space is available for a short-term popup.',
      trigger: { type: 'random', probability_per_week: 0.04, earliest_week: 30, latest_week: 70 },
      effects: {},
      narrative_prompt_context: 'A trendy retail space just opened up for a 2-week popup.',
      choices: [
        { id: 'take_it', label: 'Take the popup ($5K-$15K)', effects: { cash: -10000, brand_awareness: 10 } },
        { id: 'pass', label: 'Pass on it', effects: {} },
      ],
    },
    {
      id: 'competitor_collapse',
      name: 'Competitor Collapse',
      type: 'competitor',
      description: 'A major fast fashion player exits the market.',
      trigger: { type: 'random', probability_per_week: 0.008, earliest_week: 40, once_per_game: true },
      effects: { brand_awareness: 5 },
      narrative_prompt_context: 'A well-known fast fashion brand just announced they\'re shutting down.',
    },
    {
      id: 'holiday_season',
      name: 'Holiday Season',
      type: 'macro',
      description: 'Holiday shopping season boosts traffic across all channels.',
      trigger: { type: 'scheduled', week: 52 },
      effects: { duration_weeks: 6 },
      narrative_prompt_context: 'The holiday shopping season is here. Consumer spending is surging.',
    },
  ],

  research_reports: [
    {
      id: 'segment_deep_dive',
      name: 'Segment Deep Dive',
      description: 'Detailed analysis of customer segment preferences, price sensitivity, buying patterns, and size. Reveals hidden segment data that interviews alone can\'t surface.',
      cost: 500,
      available_from_phase: 'discovery',
      reveals: ['segment_details'],
    },
    {
      id: 'competitor_analysis',
      name: 'Competitor Intelligence Report',
      description: 'Professional analysis of competitor strategies, funding status, strengths and weaknesses. Know your enemy before you compete.',
      cost: 1000,
      available_from_phase: 'discovery',
      reveals: ['competitor_details'],
    },
    {
      id: 'market_trends',
      name: 'Market Trends Report',
      description: 'Macro trends in DTC fashion: emerging aesthetics, shifting demographics, platform changes, and seasonal patterns. Helps you time your moves.',
      cost: 1500,
      available_from_phase: 'discovery',
      reveals: ['market_trends'],
    },
    {
      id: 'financial_benchmarks',
      name: 'Financial Benchmarks',
      description: 'Industry-average CAC, LTV, gross margins, and growth rates for DTC fashion brands at your stage. Compare your metrics to what "good" looks like.',
      cost: 2000,
      available_from_phase: 'mvp',
      reveals: ['financial_benchmarks'],
    },
    {
      id: 'consultant_session',
      name: 'Strategic Consultant Session',
      description: 'A one-on-one session with a DTC fashion industry consultant. They review your entire operation and provide personalized, actionable recommendations.',
      cost: 5000,
      available_from_phase: 'mvp',
      reveals: ['consultant_advice'],
    },
  ],

  ambassador_system: {
    levels: [
      {
        id: 'referral',
        name: 'Standard Referral Program',
        description: 'Customer refers a friend, both get 15% off.',
        available_from_phase: 'mvp',
        config: { discount_percent: 15 },
      },
      {
        id: 'affiliate',
        name: 'Affiliate Program',
        description: 'Anyone signs up, gets unique link, earns 10-15% commission.',
        available_from_phase: 'mvp',
        config: { commission_percent: 12, setup_cost: 500 },
      },
      {
        id: 'ambassador',
        name: 'Ambassador Program',
        description: 'Ambassadors buy at 40% discount, sell at retail, plus 5% recruitment bonus.',
        available_from_phase: 'pivot',
        config: { wholesale_discount: 40, recruitment_bonus_percent: 5 },
      },
      {
        id: 'tiered_mlm',
        name: 'Tiered Rewards Program',
        description: 'Silver/Gold/Platinum tiers with $99 starter kit fee. This is the line.',
        available_from_phase: 'scale',
        config: { starter_kit_fee: 99, tiers: ['silver', 'gold', 'platinum'] },
        outcomes: {
          best_case: { probability: 0.3, description: 'Explosive short-term growth. Revenue spikes.', effects: {} },
          moderate: { probability: 0.4, description: 'Growth spikes then flattens. Ambassador churn increases.', effects: {} },
          worst_case: { probability: 0.3, description: 'TikTok exposé goes viral. Major brand damage. Regulatory inquiry.', effects: {} },
        },
      },
    ],
  },

  scoring: {
    financial: { weight: 0.35, components: ['revenue', 'profit', 'cash_position', 'valuation'] },
    operational: { weight: 0.25, components: ['ltv_cac_ratio', 'retention', 'gross_margin', 'inventory_efficiency'] },
    strategic: { weight: 0.25, components: ['data_driven_decisions', 'pivot_quality', 'adaptation'] },
    ethical: { weight: 0.15, components: ['ethical_decision_map'] },
  },

  ai_prompts: {
    system_context: 'You are simulating a US-based direct-to-consumer fast fashion market. Generate realistic, nuanced content. Reward interpretation over optimization. Content should feel like real business situations — messy, ambiguous, sometimes contradictory.',
    interview_style: 'Real customers ramble, go off-topic, say what they think you want to hear, and sometimes reveal genuine insights buried in tangents. Make interviews feel authentic, not clean.',
    noise_instructions: {
      low: 'Signals are relatively clear. Most data points in the same direction. Some noise but the pattern is visible.',
      medium: 'Mix of signal and noise. Contradictory data points. Students must weigh evidence carefully. Some misleading enthusiasm.',
      high: 'Heavy noise. Misleading signals common. Polite lies frequent. Only persistent patterns across multiple data points are reliable.',
    },
    advisor_personalities: {
      fashion_advisor: 'Experienced fashion industry veteran. Sometimes gives outdated advice. Enthusiastic about trends they personally like.',
      tech_mentor: 'Silicon Valley mindset. Pushes for rapid scaling, data-driven decisions. May not understand fashion nuances.',
      college_friends: 'Supportive but unqualified. Will say they love everything. Their feedback reflects friendship, not market reality.',
    },
  },

  state_visibility: {
    cash: { visible: true, display: 'numeric' },
    founder_energy: { visible: true, display: 'qualitative', qualitative_labels: { '0-20': 'Burned Out', '21-40': 'Exhausted', '41-60': 'Tired', '61-80': 'Good', '81-100': 'Energized' } },
    weeks_elapsed: { visible: true, display: 'numeric' },
    interviews_completed: { visible: true, display: 'numeric' },
    interview_quality_score: { visible: false },
    signal_clarity: { visible: false },
    hypotheses: { visible: true },
    network_connections: { visible: true },
    advisor_trust: { visible: false },
    brand_awareness: { visible: false, reveal_in_phase: 'scale' },
    brand_reputation: { visible: true, display: 'qualitative', qualitative_labels: { '0-20': 'Poor', '21-40': 'Weak', '41-60': 'Neutral', '61-80': 'Good', '81-100': 'Excellent' } },
    website_quality: { visible: true, display: 'numeric' },
    supplier_reliability: { visible: false },
    operational_debt: { visible: false },
    team_morale: { visible: true, display: 'qualitative', qualitative_labels: { '0-20': 'Mutinous', '21-40': 'Low', '41-60': 'Okay', '61-80': 'Good', '81-100': 'Excellent' } },
    investor_interest: { visible: true, display: 'qualitative' },
  },
};
