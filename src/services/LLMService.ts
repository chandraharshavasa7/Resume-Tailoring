interface LLMProvider {
  name: string
  apiKey: string
  endpoint: string
  model: string
  requestsUsed: number
  maxRequests: number
}

interface AnalysisResult {
  extractedSkills: string[]
  suggestedProjects: Array<{
    title: string
    category: string
    description: string[]
    tools: string[]
  }>
  relevantCoursework: string[]
  matchingKeywords: string[]
}

export class LLMService {
  private providers: LLMProvider[] = []
  private currentProviderIndex = 0

  constructor() {
    // Initialize with default Groq endpoints
    this.initializeDefaultProviders()
  }

  private initializeDefaultProviders() {
    const defaultProviders = [
      {
        name: "Groq-4",
        apiKey: "", // User must provide their own API key
        endpoint: "https://api.groq.com/openai/v1/chat/completions",
        model: "llama-3.1-8b-instant",
        requestsUsed: 0,
        maxRequests: 30, // Groq free tier limit per minute
      },
      {
        name: "Groq-5",
        apiKey: "", // User must provide their own API key
        endpoint: "https://api.groq.com/openai/v1/chat/completions",
        model: "llama-3.3-70b-versatile",
        requestsUsed: 0,
        maxRequests: 30,
      },
    ]
    this.providers = defaultProviders
  }

  addApiKey(name: string, apiKey: string) {
    const provider = this.providers.find((p) => p.name === name)
    if (provider) {
      provider.apiKey = apiKey.trim() // Trim whitespace from API key
      console.log(`API key added for ${name}`)
    }
  }

  hasValidApiKeys(): boolean {
    return this.providers.some((p) => p.apiKey && p.apiKey.trim().length > 0)
  }

  async testApiConnection(): Promise<{ success: boolean; message: string; provider?: string }> {
    if (!this.hasValidApiKeys()) {
      return { success: false, message: "No API keys configured" }
    }

    const provider = this.providers.find((p) => p.apiKey && p.apiKey.trim().length > 0)
    if (!provider) {
      return { success: false, message: "No valid provider found" }
    }

    try {
      console.log(`[v0] Testing API connection with ${provider.name}`)

      const response = await fetch(provider.endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${provider.apiKey.trim()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: provider.model,
          messages: [
            {
              role: "user",
              content:
                'Say \'API test successful\' in JSON format: {"status": "success", "message": "API test successful"}',
            },
          ],
          temperature: 0.1,
          max_tokens: 100,
          stream: false,
        }),
      })

      const responseText = await response.text()
      console.log(`[v0] Test response: status=${response.status}, body=${responseText}`)

      if (!response.ok) {
        return {
          success: false,
          message: `API test failed: ${response.status} - ${responseText}`,
          provider: provider.name,
        }
      }

      const data = JSON.parse(responseText)
      const content = data.choices?.[0]?.message?.content || ""

      return {
        success: true,
        message: `API test successful with ${provider.name}. Response: ${content}`,
        provider: provider.name,
      }
    } catch (error) {
      console.error(`[v0] API test error:`, error)
      return {
        success: false,
        message: `API test failed: ${error.message}`,
        provider: provider.name,
      }
    }
  }

  private async makeRequest(prompt: string): Promise<string> {
    if (!this.hasValidApiKeys()) {
      throw new Error("No API keys configured. Please add at least one valid Groq API key in the Setup tab.")
    }

    console.log(
      "[v0] Available providers:",
      this.providers.map((p) => ({
        name: p.name,
        hasKey: !!p.apiKey,
        keyLength: p.apiKey?.length || 0,
        requestsUsed: p.requestsUsed,
        maxRequests: p.maxRequests,
      })),
    )

    for (let attempts = 0; attempts < this.providers.length; attempts++) {
      const provider = this.providers[this.currentProviderIndex]

      console.log(`[v0] Trying provider ${provider.name}, attempt ${attempts + 1}`)

      if (!provider.apiKey || provider.apiKey.trim().length === 0) {
        console.log(`[v0] Provider ${provider.name} has no API key, skipping`)
        this.currentProviderIndex = (this.currentProviderIndex + 1) % this.providers.length
        continue
      }

      if (provider.requestsUsed >= provider.maxRequests) {
        console.log(
          `[v0] Provider ${provider.name} limit reached (${provider.requestsUsed}/${provider.maxRequests}), switching...`,
        )
        this.currentProviderIndex = (this.currentProviderIndex + 1) % this.providers.length
        continue
      }

      try {
        const requestBody = {
          model: provider.model,
          messages: [
            {
              role: "system",
              content:
                "You are a professional resume optimization expert. Analyze the job description and resume, then provide a JSON response with specific recommendations. Always respond with valid JSON only, no additional text.",
            },
            {
              role: "user",
              content: prompt,
            },
          ],
          temperature: 0.1, // Lower temperature for more consistent JSON output
          max_tokens: 4000, // Increased token limit
          stream: false, // Ensure we get complete response
        }

        console.log(`[v0] Making request to ${provider.name} with model ${provider.model}`)
        console.log(`[v0] Request body:`, JSON.stringify(requestBody, null, 2))

        const response = await fetch(provider.endpoint, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${provider.apiKey.trim()}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(requestBody),
        })

        const responseText = await response.text()
        console.log(
          `[v0] Response from ${provider.name}: status=${response.status}, body=${responseText.slice(0, 500)}...`,
        )

        if (!response.ok) {
          if (response.status === 401) {
            throw new Error(`Invalid API key for ${provider.name}. Please check your API key format and try again.`)
          } else if (response.status === 429) {
            console.log(`[v0] Rate limit hit for ${provider.name}, marking as exhausted`)
            provider.requestsUsed = provider.maxRequests // Mark as exhausted
            this.currentProviderIndex = (this.currentProviderIndex + 1) % this.providers.length
            continue
          } else if (response.status === 400) {
            console.error(`[v0] Bad request for ${provider.name}:`, responseText)
            throw new Error(`Invalid request format for ${provider.name}: ${responseText}`)
          } else {
            throw new Error(`API error from ${provider.name}: ${response.status} - ${responseText}`)
          }
        }

        let data
        try {
          data = JSON.parse(responseText)
        } catch (parseError) {
          console.error(`[v0] Failed to parse response JSON:`, parseError)
          throw new Error(`Invalid JSON response from ${provider.name}`)
        }

        provider.requestsUsed++

        const content = data.choices?.[0]?.message?.content || ""
        if (!content) {
          console.error(`[v0] Empty content in response:`, data)
          throw new Error("Empty response from API")
        }

        console.log(`[v0] Success! Got response from ${provider.name}`)
        console.log(`[v0] Response content:`, content.slice(0, 200))
        return content
      } catch (error) {
        console.error(`[v0] Error with provider ${provider.name}:`, error)
        if (error.message.includes("Invalid API key")) {
          // Don't switch providers for invalid API key, let user know immediately
          throw error
        }
        this.currentProviderIndex = (this.currentProviderIndex + 1) % this.providers.length

        if (attempts === this.providers.length - 1) {
          throw error
        }
      }
    }

    throw new Error("All API providers exhausted or failed. Please check your API keys and try again.")
  }

  async analyzeJobDescription(jobDescription: string, currentResume: string): Promise<AnalysisResult> {
    const analysisPrompt = `
Analyze this job description and suggest resume improvements. Respond with ONLY valid JSON in this exact format:

{
  "extractedSkills": ["skill1", "skill2", "skill3"],
  "suggestedProjects": [
    {
      "title": "Project Name",
      "category": "Full-Stack Development",
      "description": ["Built feature X", "Implemented Y", "Achieved Z", "Used technologies A, B, C"],
      "tools": ["React", "Node.js", "MongoDB"]
    }
  ],
  "relevantCoursework": ["Course 1", "Course 2"],
  "matchingKeywords": ["keyword1", "keyword2", "keyword3"]
}

JOB DESCRIPTION:
${jobDescription}

CURRENT RESUME SKILLS:
${this.extractCurrentSkills(currentResume)}

Provide exactly 3 suggested projects that match the job requirements. Each project should have exactly 4 description points.
`

    try {
      const response = await this.makeRequest(analysisPrompt)
      console.log("[v0] Raw LLM response:", response)

      let parsedResult = null

      // Method 1: Try to parse the entire response as JSON
      try {
        parsedResult = JSON.parse(response.trim())
      } catch (e) {
        console.log("[v0] Method 1 failed, trying method 2")
      }

      // Method 2: Extract JSON object from response
      if (!parsedResult) {
        const jsonMatch = response.match(/\{[\s\S]*\}/)
        if (jsonMatch) {
          try {
            parsedResult = JSON.parse(jsonMatch[0])
          } catch (e) {
            console.log("[v0] Method 2 failed, trying method 3")
          }
        }
      }

      // Method 3: Look for JSON between code blocks
      if (!parsedResult) {
        const codeBlockMatch = response.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/)
        if (codeBlockMatch) {
          try {
            parsedResult = JSON.parse(codeBlockMatch[1])
          } catch (e) {
            console.log("[v0] Method 3 failed")
          }
        }
      }

      // Method 4: Try to clean and parse
      if (!parsedResult) {
        try {
          const cleaned = response.replace(/```json|```/g, "").trim()
          parsedResult = JSON.parse(cleaned)
        } catch (e) {
          console.log("[v0] Method 4 failed")
        }
      }

      console.log("[v0] Parsed result:", parsedResult)

      if (parsedResult && this.validateAnalysisResult(parsedResult)) {
        return parsedResult
      }

      console.warn("[v0] Failed to parse JSON, providing fallback response")
      return {
        extractedSkills: ["JavaScript", "Python", "React", "Node.js"],
        suggestedProjects: [
          {
            title: "Full-Stack Web Application",
            category: "Full-Stack Development",
            description: [
              "Built a responsive web application using modern frameworks",
              "Implemented user authentication and authorization",
              "Integrated with external APIs and databases",
              "Deployed using cloud services with CI/CD pipeline",
            ],
            tools: ["React", "Node.js", "MongoDB", "AWS"],
          },
        ],
        relevantCoursework: ["Web Development", "Database Systems"],
        matchingKeywords: ["development", "programming", "software"],
      }
    } catch (error) {
      console.error("[v0] Error analyzing job description:", error)
      throw new Error(`AI analysis failed: ${error.message}`)
    }
  }

  private extractCurrentSkills(resume: string): string {
    const skillsMatch = resume.match(/\\section\{Technical Skills\}[\s\S]*?\\end\{itemize\}/)
    return skillsMatch ? skillsMatch[0] : ""
  }

  private extractCurrentProjects(resume: string): string {
    const projectsMatch = resume.match(/\\section\{Projects\}[\s\S]*?\\resumeSubHeadingListEnd/)
    return projectsMatch ? projectsMatch[0] : ""
  }

  getProviderStatus() {
    return this.providers.map((p) => ({
      name: p.name,
      hasApiKey: !!p.apiKey,
      requestsUsed: p.requestsUsed,
      maxRequests: p.maxRequests,
      isActive: this.providers[this.currentProviderIndex].name === p.name,
    }))
  }

  resetUsageLimits() {
    this.providers.forEach((p) => (p.requestsUsed = 0))
    console.log("Usage limits reset for all providers")
  }

  private validateAnalysisResult(result: any): boolean {
    return (
      result &&
      Array.isArray(result.extractedSkills) &&
      Array.isArray(result.suggestedProjects) &&
      Array.isArray(result.relevantCoursework) &&
      Array.isArray(result.matchingKeywords) &&
      result.suggestedProjects.every(
        (project: any) =>
          project.title && project.category && Array.isArray(project.description) && Array.isArray(project.tools),
      )
    )
  }
}

export const llmService = new LLMService()
