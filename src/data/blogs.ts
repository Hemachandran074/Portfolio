import agentSkillsHeader from '../BlogPost/AgentSkillBlog(Header).png'
import agentSkillsDiagram from '../BlogPost/AgentSkillBlog(Diagram).png'
import agentSkillsEcosystem from '../BlogPost/AgentSkillBlog(Skills).png'

export type BlogBlock =
  | {
      type: 'paragraph'
      text: string
    }
  | {
      type: 'heading'
      text: string
    }
  | {
      type: 'ordered-list'
      items: { lead: string; text: string }[]
    }
  | {
      type: 'image'
      src: string
      alt: string
      variant?: 'diagram' | 'dark-banner' | 'standard'
    }
  | {
      type: 'links'
      items: { label: string; href: string }[]
    }
  | {
      type: 'callout'
      text: string
    }
  | {
      type: 'references'
      text: string
    }

export type BlogPost = {
  id: string
  title: string
  cardTitle?: string
  tag: string
  author: string
  authorRole: string
  readTime: string
  date: string
  excerpt: string
  coverImage: string
  coverAlt: string
  blocks: BlogBlock[]
}

export const blogs: BlogPost[] = [
  {
    id: 'agent-skills-specialize-on-demand',
    title: 'Agent Skills: Teaching AI Agents to Specialize on Demand',
    cardTitle: 'Agent Skills: Specializing AI',
    tag: 'AI Agents',
    author: 'Hemachandran',
    authorRole: 'AI & ML Engineer',
    readTime: '6 min read',
    date: '2026',
    excerpt:
      'How modular Agent Skills, progressive disclosure, and open standards turn generalist models into reliable specialists.',
    coverImage: agentSkillsHeader,
    coverAlt: 'Agent Skills header emblem on dark slate background',
    blocks: [
      {
        type: 'paragraph',
        text: 'Artificial Intelligence is rapidly evolving from systems that simply answer questions to systems that can independently perform complex tasks. This shift has given rise to AI agents—intelligent software entities capable of reasoning, planning, using external tools, and taking actions to achieve specific goals. However, what truly transforms an AI model into an effective agent is not just its intelligence, but the skills it possesses.',
      },
      {
        type: 'paragraph',
        text: 'Agent skills are modular capabilities that enable AI agents to interact with applications, retrieve information, analyze data, execute workflows, and collaborate with both humans and other agents. Whether it is searching the web, managing files, writing code, scheduling tasks, or accessing enterprise systems, these skills allow AI agents to move beyond conversation and become capable digital assistants that solve real-world problems.',
      },
      {
        type: 'paragraph',
        text: 'As organizations increasingly adopt agentic AI across industries such as healthcare, education, finance, manufacturing, and software development, understanding agent skills has become essential for every AI enthusiast and aspiring engineer. This article explores the concept of agent skills, how they work, their different categories, practical applications, and the role they play in shaping the future of intelligent automation.',
      },
      {
        type: 'heading',
        text: 'The Problem Skills Solve',
      },
      {
        type: 'paragraph',
        text: "Every student who has built an agentic pipeline knows the frustration: your agent is a brilliant generalist, but the moment a task requires domain-specific know-how — a company's report format, a niche API's quirks, a repeatable multi-step workflow — you're stuffing that knowledge into an ever-growing system prompt, or worse, re-explaining it in every conversation.",
      },
      {
        type: 'paragraph',
        text: 'In late 2025, Anthropic introduced Agent Skills to address exactly this gap. A Skill is nothing exotic — just a folder containing a `SKILL.md` file, optionally accompanied by scripts, reference documents, and templates. But the idea behind it borrows a very human metaphor: building a skill for an agent is like writing an onboarding guide for a new hire. The agent itself stays a generalist. The skill is what tells it how to operate in a specific domain — what to do, what to avoid, and which tools or procedures to follow.',
      },
      {
        type: 'paragraph',
        text: "Since its introduction, this simple format has grown well beyond Claude. It became an open standard at `agentskills.io`, and was adopted across GitHub Copilot, Cursor, OpenAI Codex, Gemini CLI, and roughly forty other agentic tools — a trajectory strikingly similar to how Anthropic's Model Context Protocol (MCP) became the de facto standard for tool use.",
      },
      {
        type: 'heading',
        text: 'Why Not Just Use a Bigger Prompt?',
      },
      {
        type: 'paragraph',
        text: 'For anyone who has worked with LangGraph or CrewAI pipelines, the instinct to cram more instructions into the system prompt is familiar — and so is watching context windows bloat and performance degrade as a result. Skills solve this through a principle called progressive disclosure:',
      },
      {
        type: 'ordered-list',
        items: [
          {
            lead: 'Default state —',
            text: "only the names and descriptions of installed skills sit in the agent's context, alongside the core system prompt.",
          },
          {
            lead: 'Skill triggered —',
            text: 'when a task matches a skill’s description, the agent reads the full `SKILL.md` body into context.',
          },
          {
            lead: 'Optional file loading —',
            text: 'if that file references additional resources (say, `forms.md` or a helper script), the agent loads them only if the task actually needs them.',
          },
          {
            lead: 'Execution —',
            text: 'the agent completes the task using the now-loaded instructions, optionally running bundled code as a deterministic tool rather than generating it token-by-token.',
          },
        ],
      },
      {
        type: 'paragraph',
        text: 'That last point matters for anyone who has reasoned about efficiency in agentic systems: sorting a list, parsing a form, or running a fixed calculation is far cheaper and more reliable as an executed script than as model-generated reasoning. Skills let an agent decide, at runtime, whether to treat a piece of code as something to run or something to read as documentation — a small distinction that saves a lot of both tokens and reliability headaches.',
      },
      {
        type: 'heading',
        text: 'The Skills Architecture',
      },
      {
        type: 'paragraph',
        text: 'The architecture of Agent Skills is designed around a modular approach, where an AI agent is equipped with specialized capabilities that can be added or removed based on the task it needs to perform. Instead of relying solely on its language model, the agent can access external tools, execute code, process different file formats, and interact with remote services. Each skill operates as an independent module, making the system scalable, reusable, and easy to maintain. This architecture enables AI agents to move beyond simple conversations and perform complex, real-world tasks efficiently.',
      },
      {
        type: 'image',
        src: agentSkillsDiagram,
        alt: 'Agent + Skills + Computer architecture showing system prompt, equipped skills, MCP servers, and virtual machine file system',
        variant: 'diagram',
      },
      {
        type: 'heading',
        text: 'How Skills Works',
      },
      {
        type: 'paragraph',
        text: 'Agent skills follow a simple lifecycle that enables AI agents to perform tasks efficiently while keeping their context lightweight.',
      },
      {
        type: 'ordered-list',
        items: [
          {
            lead: 'Discovery:',
            text: 'When the agent starts, it scans all available skills and loads only their names and descriptions, not the complete content.',
          },
          {
            lead: 'Matching:',
            text: "Based on the user's request, the agent identifies the most relevant skill or allows the user to explicitly select one.",
          },
          {
            lead: 'Activation:',
            text: "The selected skill's instructions are loaded, guiding the agent on how to complete the task.",
          },
          {
            lead: 'Resource Loading:',
            text: 'If additional files, templates, or scripts are required, they are loaded only when needed.',
          },
          {
            lead: 'Execution:',
            text: "The agent follows the skill's instructions and may execute code or helper scripts for precise and reliable task completion.",
          },
          {
            lead: 'Completion:',
            text: 'After the task is finished, the skill is unloaded from the active context, allowing the agent to remain efficient and ready for the next task.',
          },
        ],
      },
      {
        type: 'paragraph',
        text: 'This on-demand workflow enables AI agents to manage a large collection of skills while using only the information necessary for the current task, making them scalable, efficient, and highly adaptable.',
      },
      {
        type: 'heading',
        text: 'Skills vs. Tools vs. MCP: Where This Fits',
      },
      {
        type: 'paragraph',
        text: "It's worth being precise about what Skills are not. They are not a replacement for tools or MCP servers — those still provide the actual capabilities (API calls, database access, file operations) an agent invokes. Skills sit one layer above: they package the procedural knowledge of when and how to use those capabilities correctly for a given domain. A useful way to think about it: MCP gives an agent hands; Skills give it a manual for a specific job.",
      },
      {
        type: 'paragraph',
        text: "This composability is what makes Skills interesting for research and coursework alike. A multi-agent system — whether built with LangGraph's stateful graph execution or CrewAI's role-based orchestration — can attach domain-specific skills to individual agents without retraining anything or redesigning the pipeline architecture. For a construction-material-tracking pipeline, for instance, a skill could encode the exact disambiguation rules for fuzzy site-name resolution; for a RAG-based platform, a skill could encode a team's specific chunking and citation conventions.",
      },
      {
        type: 'image',
        src: agentSkillsEcosystem,
        alt: 'SKILLS: The Open Agent Skills Ecosystem banner',
        variant: 'dark-banner',
      },
      {
        type: 'heading',
        text: 'Agent Skills as an Open Standard',
      },
      {
        type: 'paragraph',
        text: "Skills didn't stay a Claude-only feature for long. On December 18, 2025, Anthropic released Agent Skills as an open standard, publishing the specification and SDK so any AI platform could adopt it — meaning a skill built for Claude works identically in OpenAI Codex, Gemini CLI, GitHub Copilot, Cursor, VS Code, and over 20 other platforms. The specification itself now lives at `agentskills.io`, alongside a companion GitHub organization where the format documentation, SDK, and example skills are maintained. The repository describes Agent Skills as a lightweight, open format for extending AI agent capabilities with specialized knowledge and workflows, released under the permissive Apache 2.0 license for code and CC-BY-4.0 for documentation — terms deliberately chosen to invite community contribution rather than lock the format to a single vendor.",
      },
      {
        type: 'links',
        items: [
          { label: 'agentskills.io', href: 'https://agentskills.io/' },
          { label: 'skills.sh', href: 'https://www.skills.sh/' },
        ],
      },
      {
        type: 'heading',
        text: 'Why This Matters for Us',
      },
      {
        type: 'paragraph',
        text: 'Skills offer a genuinely useful lens for a recurring design question: how much should live in the prompt, how much in code, and how much should be dynamically loaded only when relevant? That question sits at the heart of building reliable, scalable agents rather than fragile demos.',
      },
      {
        type: 'paragraph',
        text: "Given that the format is simple (literally folders of Markdown and scripts), lightweight to prototype, and now vendor-neutral across the agentic tooling ecosystem, it's a low-cost, high-leverage thing to experiment with in any final-year project involving agents — from reliability-focused pipelines to research prototypes that need to specialize a general-purpose model without fine-tuning it.",
      },
      {
        type: 'callout',
        text: "In the end, the smartest agents aren't the ones that know everything — they're the ones that know exactly which folder to open.",
      },
      {
        type: 'references',
        text: 'References: Anthropic, "Equipping agents for the real world with Agent Skills" (Anthropic Engineering); agentskills.io Agent Skills Overview and Specification.',
      },
    ],
  },
]
