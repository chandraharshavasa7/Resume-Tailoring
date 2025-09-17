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

export class ResumeProcessor {
  static tailorResume(originalResume: string, analysisResult: AnalysisResult) {
    let tailoredResume = originalResume
    const changes = {
      addedSkills: [] as string[],
      replacedProjects: [] as Array<{ original: string; new: string }>,
      addedCoursework: [] as string[],
    }

    // 1. Update Technical Skills section
    if (analysisResult.extractedSkills.length > 0) {
      tailoredResume = this.updateSkillsSection(tailoredResume, analysisResult.extractedSkills)
      changes.addedSkills = analysisResult.extractedSkills
    }

    // 2. Replace Projects section
    if (analysisResult.suggestedProjects.length > 0) {
      const projectReplacementResult = this.replaceProjectsSection(tailoredResume, analysisResult.suggestedProjects)
      tailoredResume = projectReplacementResult.resume
      changes.replacedProjects = projectReplacementResult.changes
    }

    // 3. Update Coursework section
    if (analysisResult.relevantCoursework.length > 0) {
      tailoredResume = this.updateCourseworkSection(tailoredResume, analysisResult.relevantCoursework)
      changes.addedCoursework = analysisResult.relevantCoursework
    }

    return {
      tailoredResume,
      changes,
    }
  }

  private static updateSkillsSection(resume: string, newSkills: string[]): string {
    const skillsRegex = /\\section\{Technical Skills\}[\s\S]*?\\end\{itemize\}/
    const skillsMatch = resume.match(skillsRegex)

    if (!skillsMatch) {
      return resume // Skills section not found
    }

    const existingSkillsSection = skillsMatch[0]

    // Parse existing skills by category from the well-formatted LaTeX structure
    const skillCategories: { [key: string]: string[] } = {}

    // Extract existing skills from textbf categories
    const categoryRegex = /\\textbf\{([^}]+):\}\s*([^\\]+)/g
    let match
    while ((match = categoryRegex.exec(existingSkillsSection)) !== null) {
      const category = match[1].trim()
      const skillsText = match[2].replace(/\\\\\[4pt\]/g, "").trim()
      const skills = skillsText
        .split(",")
        .map((s) => s.trim())
        .filter((s) => s.length > 0)
      skillCategories[category] = skills
    }

    // Add new skills to appropriate existing categories only
    newSkills.forEach((skill) => {
      const category = this.findBestExistingCategory(skill, Object.keys(skillCategories))
      if (category && skillCategories[category]) {
        // Only add if not already present
        const exists = skillCategories[category].some(
          (existing) =>
            existing.toLowerCase().includes(skill.toLowerCase()) ||
            skill.toLowerCase().includes(existing.toLowerCase()),
        )
        if (!exists) {
          skillCategories[category].push(skill)
        }
      }
    })

    // Rebuild the skills section maintaining the exact LaTeX structure
    let newSkillsSection = `\\section{Technical Skills}

\\begin{itemize}[leftmargin=*] % full width
  \\setlength\\itemsep{8pt} % adds space between items
  \\small{\\item{`

    const categoryEntries = Object.entries(skillCategories)
    categoryEntries.forEach(([category, skills], index) => {
      if (skills.length > 0) {
        newSkillsSection += `\n    \\textbf{${category}:} ${skills.join(", ")}.`
        if (index < categoryEntries.length - 1) {
          newSkillsSection += ` \\\\[4pt]`
        } else {
          newSkillsSection += ` \\\\`
        }
      }
    })

    newSkillsSection += `
  }}
\\end{itemize}`

    return resume.replace(existingSkillsSection, newSkillsSection)
  }

  private static findBestExistingCategory(skill: string, existingCategories: string[]): string | null {
    const skillLower = skill.toLowerCase()

    // Direct category matches
    const categoryMappings: { [key: string]: string[] } = {
      "Programming Languages": [
        "java",
        "python",
        "c++",
        "c#",
        "javascript",
        "typescript",
        "go",
        "rust",
        "kotlin",
        "scala",
      ],
      Technologies: ["docker", "kubernetes", "jenkins", "git", "github", "gitlab", "ci/cd", "microservices"],
      "Web Technologies": ["react", "angular", "vue", "html", "css", "node.js", "express", "nextjs", "reactjs"],
      Databases: ["mysql", "postgresql", "mongodb", "redis", "elasticsearch", "oracle", "nosql"],
      "Cloud Technologies": ["aws", "azure", "gcp", "heroku", "vercel", "cloud"],
      Frameworks: ["spring", "django", "flask", "express", "fastapi", "hibernate", "jpa"],
      Tools: ["maven", "gradle", "webpack", "vite", "jest", "cypress", "junit", "selenium"],
      "IDEs/Servers": ["eclipse", "intellij", "vscode", "tomcat", "apache"],
      "XML Technologies": ["xml", "xslt", "xpath"],
      "Web Services": ["soap", "rest", "api"],
      Methodologies: ["agile", "scrum", "devops"],
      "Operating Systems": ["windows", "linux", "unix", "macos"],
      "Version Control": ["git", "svn", "cvs", "github", "gitlab"],
    }

    // Find best matching existing category
    for (const existingCategory of existingCategories) {
      const mappings = categoryMappings[existingCategory] || []
      if (mappings.some((keyword) => skillLower.includes(keyword) || keyword.includes(skillLower))) {
        return existingCategory
      }
    }

    // Fallback to Technologies if it exists
    return existingCategories.includes("Technologies") ? "Technologies" : null
  }

  private static replaceProjectsSection(resume: string, suggestedProjects: any[]) {
    // Find the Projects section
    const projectsRegex = /\\section\{Projects\}([\s\S]*?)\\resumeSubHeadingListEnd/
    const projectsMatch = resume.match(projectsRegex)

    if (!projectsMatch) {
      return { resume, changes: [] }
    }

    const changes: Array<{ original: string; new: string }> = []

    // Generate new projects section
    let newProjectsSection = `\\section{Projects}
    \\vspace{-5pt}
    \\resumeSubHeadingListStart`

    suggestedProjects.slice(0, 3).forEach((project) => {
      const projectLatex = `
    \\resumeProjectHeading
  {\\textbf{${project.title}} $|$ \\emph{${project.category}}}{}
  \\resumeItemListStart
${project.description.map((desc: string) => `    \\resumeItem{${desc}}`).join("\n")}
    \\resumeItem{Tools: ${project.tools.join(", ")}}
  \\resumeItemListEnd
  \\vspace{-13pt}`

      newProjectsSection += projectLatex
      changes.push({
        original: "Generated by AI",
        new: project.title,
      })
    })

    newProjectsSection += `

    \\resumeSubHeadingListEnd`

    return {
      resume: resume.replace(projectsMatch[0], newProjectsSection),
      changes,
    }
  }

  private static updateCourseworkSection(resume: string, newCoursework: string[]): string {
    // Find the Relevant Coursework section
    const courseworkRegex = /\\section\{Relevant Coursework\}([\s\S]*?)\\end\{multicols\}/
    const courseworkMatch = resume.match(courseworkRegex)

    if (!courseworkMatch) {
      return resume // Coursework section not found
    }

    const existingCourseworkSection = courseworkMatch[0]

    // Extract existing coursework items
    const itemRegex = /\\item\\small\s+([^\\]+)/g
    const existingItems: string[] = []
    let match
    while ((match = itemRegex.exec(existingCourseworkSection)) !== null) {
      existingItems.push(match[1].trim())
    }

    // Add new coursework items (avoid duplicates)
    const allItems = [...existingItems]
    newCoursework.forEach((course) => {
      if (!allItems.some((item) => item.toLowerCase().includes(course.toLowerCase()))) {
        allItems.push(course)
      }
    })

    // Rebuild the coursework section
    let newCourseworkSection = `\\section{Relevant Coursework}
    %\\resumeSubHeadingListStart
        \\begin{multicols}{4}
            \\begin{itemize}[itemsep=-5pt, parsep=3pt]`

    allItems.forEach((item) => {
      newCourseworkSection += `\n                \\item\\small ${item}`
    })

    newCourseworkSection += `
            \\end{itemize}
        \\end{multicols}`

    return resume.replace(existingCourseworkSection, newCourseworkSection)
  }
}
