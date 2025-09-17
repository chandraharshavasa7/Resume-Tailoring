"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Key, RefreshCw, CheckCircle, XCircle, TestTube } from "lucide-react"
import { llmService } from "@/services/LLMService"
import { useToast } from "@/hooks/use-toast"

export const APIKeyManager = () => {
  const [apiKeys, setApiKeys] = useState<{ [key: string]: string }>({})
  const [providerStatus, setProviderStatus] = useState(llmService.getProviderStatus())
  const [isTestingApi, setIsTestingApi] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    const interval = setInterval(refreshStatus, 60000) // Refresh every minute
    return () => clearInterval(interval)
  }, [])

  const refreshStatus = () => {
    setProviderStatus(llmService.getProviderStatus())
  }

  const handleApiKeyChange = (providerName: string, value: string) => {
    setApiKeys((prev) => ({
      ...prev,
      [providerName]: value,
    }))
  }

  const handleSaveApiKey = (providerName: string) => {
    const apiKey = apiKeys[providerName]
    if (!apiKey || apiKey.trim().length === 0) {
      toast({
        title: "Invalid API Key",
        description: "Please enter a valid API key.",
        variant: "destructive",
      })
      return
    }

    if (apiKey.trim().length < 20) {
      toast({
        title: "Invalid API Key Format",
        description: "Groq API keys should be longer than 20 characters. Please check your API key.",
        variant: "destructive",
      })
      return
    }

    llmService.addApiKey(providerName, apiKey)
    refreshStatus()

    setApiKeys((prev) => ({
      ...prev,
      [providerName]: "",
    }))

    toast({
      title: "API Key Saved",
      description: `API key for ${providerName} has been saved successfully.`,
    })
  }

  const handleTestApi = async () => {
    if (!llmService.hasValidApiKeys()) {
      toast({
        title: "No API Keys",
        description: "Please add at least one API key before testing.",
        variant: "destructive",
      })
      return
    }

    setIsTestingApi(true)
    try {
      const result = await llmService.testApiConnection()

      if (result.success) {
        toast({
          title: "API Test Successful",
          description: result.message,
        })
      } else {
        toast({
          title: "API Test Failed",
          description: result.message,
          variant: "destructive",
        })
      }
    } catch (error) {
      toast({
        title: "API Test Error",
        description: `Test failed: ${error.message}`,
        variant: "destructive",
      })
    } finally {
      setIsTestingApi(false)
    }
  }

  const handleResetLimits = () => {
    llmService.resetUsageLimits()
    refreshStatus()
    toast({
      title: "Limits Reset",
      description: "Usage limits have been reset for all providers.",
    })
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Key className="w-5 h-5" />
          LLM API Configuration
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="bg-muted/50 p-4 rounded-lg">
          <p className="text-sm text-muted-foreground mb-2">
            Add your Groq API keys for automatic fallback when limits are reached. Get free API keys from{" "}
            <a
              href="https://console.groq.com/keys"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              console.groq.com/keys
            </a>
          </p>
          <p className="text-xs text-muted-foreground">
            API keys should start with "gsk_" and be around 50+ characters long.
          </p>
        </div>

        <div className="space-y-4">
          {providerStatus.map((provider) => (
            <div key={provider.name} className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">{provider.name}</label>
                <div className="flex items-center gap-2">
                  {provider.hasApiKey ? (
                    <CheckCircle className="w-4 h-4 text-green-500" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-500" />
                  )}
                  <Badge variant={provider.isActive ? "default" : "secondary"} className="text-xs">
                    {provider.requestsUsed}/{provider.maxRequests}
                  </Badge>
                </div>
              </div>
              <div className="flex gap-2">
                <Input
                  type="password"
                  placeholder={provider.hasApiKey ? "API key configured ✓" : "Enter Groq API key (gsk_...)"}
                  value={apiKeys[provider.name] || ""}
                  onChange={(e) => handleApiKeyChange(provider.name, e.target.value)}
                  className="flex-1"
                />
                <Button onClick={() => handleSaveApiKey(provider.name)} disabled={!apiKeys[provider.name]} size="sm">
                  Save
                </Button>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Button
            onClick={handleTestApi}
            variant="outline"
            className="bg-transparent"
            disabled={isTestingApi || !llmService.hasValidApiKeys()}
          >
            <TestTube className="w-4 h-4 mr-2" />
            {isTestingApi ? "Testing..." : "Test API"}
          </Button>

          <Button onClick={handleResetLimits} variant="outline" className="bg-transparent">
            <RefreshCw className="w-4 h-4 mr-2" />
            Reset Usage Limits
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
