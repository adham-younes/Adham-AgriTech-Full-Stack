"use client"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Loader2, Send, Sparkles, User, Bot } from "lucide-react"

interface Message {
  id: string
  role: "user" | "assistant"
  content: string
  timestamp: Date
}

export default function AIAssistantPage() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  useEffect(() => {
    // Initialize with welcome message
    setMessages([
      {
        id: "1",
        role: "assistant",
        content: "Hello! I'm your AI agricultural assistant. I can help you with crop recommendations, disease identification, irrigation advice, and weather insights. How can I assist you today?",
        timestamp: new Date()
      }
    ])
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || isLoading) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input,
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    setInput("")
    setIsLoading(true)

    try {
      // Mock AI response for demo
      setTimeout(() => {
        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: getMockResponse(input),
          timestamp: new Date()
        }
        setMessages(prev => [...prev, assistantMessage])
        setIsLoading(false)
      }, 1500)
    } catch (error) {
      console.error("Error sending message:", error)
      setIsLoading(false)
    }
  }

  const getMockResponse = (userInput: string): string => {
    const input = userInput.toLowerCase()
    
    if (input.includes("wheat") || input.includes("crop")) {
      return "Based on current soil conditions and weather patterns, wheat is an excellent choice for this season. I recommend planting between October-November with proper irrigation scheduling. The expected yield should be around 3-4 tons per hectare."
    }
    
    if (input.includes("disease") || input.includes("pest")) {
      return "I've detected patterns that suggest possible fungal infection. I recommend applying a copper-based fungicide and improving air circulation. Monitor humidity levels and consider crop rotation for next season."
    }
    
    if (input.includes("irrigation") || input.includes("water")) {
      return "Current soil moisture is at 65%. I recommend irrigating your fields in the early morning (5-7 AM) for optimal water absorption. Based on weather forecasts, you'll need about 25mm of water this week."
    }
    
    if (input.includes("weather") || input.includes("rain")) {
      return "Weather forecast shows moderate temperatures (25-30°C) with a 40% chance of rain on Wednesday. Perfect conditions for most crops. Consider adjusting your irrigation schedule accordingly."
    }
    
    return "That's an interesting question about agriculture. Based on current conditions and best practices, I'd recommend consulting with local agricultural experts for specific guidance. Is there anything specific about crop management, soil health, or weather patterns I can help you with?"
  }

  return (
    <div className="h-full flex flex-col">
      <Card className="flex-1 flex flex-col m-4">
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex gap-3 ${
                message.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              {message.role === "assistant" && (
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <Bot className="w-4 h-4 text-primary" />
                </div>
              )}
              <div
                className={`max-w-[80%] rounded-lg p-3 ${
                  message.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted"
                }`}
              >
                <p className="text-sm">{message.content}</p>
                <p className="text-xs opacity-70 mt-1">
                  {message.timestamp.toLocaleTimeString()}
                </p>
              </div>
              {message.role === "user" && (
                <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
                  <User className="w-4 h-4 text-primary-foreground" />
                </div>
              )}
            </div>
          ))}
          {isLoading && (
            <div className="flex gap-3 justify-start">
              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Bot className="w-4 h-4 text-primary" />
              </div>
              <div className="bg-muted rounded-lg p-3">
                <div className="flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span className="text-sm">Thinking...</span>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
        
        <form onSubmit={handleSubmit} className="border-t p-4">
          <div className="flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about crops, diseases, irrigation, weather..."
              disabled={isLoading}
              className="flex-1"
            />
            <Button type="submit" disabled={isLoading || !input.trim()}>
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}
