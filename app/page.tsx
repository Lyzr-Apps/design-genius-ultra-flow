'use client'

/**
 * DesignSpark - Creative Design Concept Generator
 * Complete application with Design Brief Input, Concept Results, and Concept Library
 */

import { useState, useEffect } from 'react'
import { callAIAgent, type NormalizedAgentResponse } from '@/lib/aiAgent'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Loader2 } from 'lucide-react'
import { FiFileText, FiLayers, FiBookmark, FiSend, FiSave, FiSearch, FiPalette, FiType, FiImage, FiCheckCircle, FiCopy } from 'react-icons/fi'
import { copyToClipboard } from '@/lib/clipboard'

// TypeScript interfaces based on actual agent response
interface ColorItem {
  name: string
  hex: string
  usage: string
}

interface ColorPalette {
  name: string
  colors: ColorItem[]
  mood: string
}

interface ThemeDirection {
  primary_theme: string
  description: string
  mood_board_keywords: string[]
  inspirations: string[]
}

interface VisualStyle {
  style_name: string
  characteristics: string[]
  key_elements: string[]
  atmosphere: string
}

interface SketchDescription {
  sketch_number: number
  title: string
  description: string
  elements: string[]
  layout_notes: string
}

interface FontItem {
  font_name: string
  usage: string
  characteristics: string
}

interface Typography {
  heading_fonts: FontItem[]
  body_fonts: FontItem[]
  font_pairing_rationale: string
}

interface ActionableStep {
  step_number: number
  phase: string
  action: string
  description: string
  priority: string
  estimated_time: string
}

interface DesignConceptResult {
  color_palettes: ColorPalette[]
  theme_direction: ThemeDirection
  visual_style: VisualStyle
  sketch_descriptions: SketchDescription[]
  typography: Typography
  actionable_steps: ActionableStep[]
}

interface SavedConcept {
  id: string
  projectName: string
  industry: string
  targetAudience: string
  moods: string[]
  result: DesignConceptResult
  timestamp: string
}

interface BriefFormData {
  projectName: string
  description: string
  industry: string
  targetAudience: string
  moods: string[]
  inspirationNotes: string
}

const AGENT_ID = '698581612237a2c55706afa5'

const INDUSTRIES = [
  'Tech',
  'Food',
  'Fashion',
  'Education',
  'Health',
  'Other'
]

const MOOD_OPTIONS = [
  'Modern',
  'Playful',
  'Professional',
  'Bold',
  'Minimal',
  'Vintage',
  'Luxurious'
]

export default function Home() {
  const [activeScreen, setActiveScreen] = useState<'brief' | 'results' | 'library'>('brief')
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState<BriefFormData>({
    projectName: '',
    description: '',
    industry: '',
    targetAudience: '',
    moods: [],
    inspirationNotes: ''
  })
  const [currentResult, setCurrentResult] = useState<DesignConceptResult | null>(null)
  const [savedConcepts, setSavedConcepts] = useState<SavedConcept[]>([])
  const [chatMessages, setChatMessages] = useState<Array<{ role: 'user' | 'assistant', content: string }>>([])
  const [chatInput, setChatInput] = useState('')
  const [chatLoading, setChatLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedConcept, setSelectedConcept] = useState<SavedConcept | null>(null)
  const [copiedHex, setCopiedHex] = useState<string | null>(null)

  // Load saved concepts from localStorage
  useEffect(() => {
    const stored = localStorage.getItem('designspark_concepts')
    if (stored) {
      setSavedConcepts(JSON.parse(stored))
    }
  }, [])

  // Save concepts to localStorage
  const saveToLibrary = () => {
    if (!currentResult) return

    const newConcept: SavedConcept = {
      id: Date.now().toString(),
      projectName: formData.projectName,
      industry: formData.industry,
      targetAudience: formData.targetAudience,
      moods: formData.moods,
      result: currentResult,
      timestamp: new Date().toISOString()
    }

    const updated = [newConcept, ...savedConcepts]
    setSavedConcepts(updated)
    localStorage.setItem('designspark_concepts', JSON.stringify(updated))
  }

  const toggleMood = (mood: string) => {
    setFormData(prev => ({
      ...prev,
      moods: prev.moods.includes(mood)
        ? prev.moods.filter(m => m !== mood)
        : [...prev.moods, mood]
    }))
  }

  const handleGenerateConcepts = async () => {
    if (!formData.projectName || !formData.description || !formData.industry || !formData.targetAudience || formData.moods.length === 0) {
      return
    }

    setLoading(true)

    const message = `I need a brand design for ${formData.projectName} - ${formData.description}. The target audience is ${formData.targetAudience}. I want the design to feel ${formData.moods.join(' and ')}. Industry: ${formData.industry}.${formData.inspirationNotes ? ` Additional notes: ${formData.inspirationNotes}` : ''}`

    const result = await callAIAgent(message, AGENT_ID)

    if (result.success && result.response.status === 'success') {
      setCurrentResult(result.response.result as DesignConceptResult)
      setActiveScreen('results')
      setChatMessages([{
        role: 'assistant',
        content: `I've generated comprehensive design concepts for ${formData.projectName}. You can explore the color palettes, theme direction, visual style, sketches, typography, and actionable steps on the left. Ask me anything to refine the concepts!`
      }])
    }

    setLoading(false)
  }

  const handleChatSend = async () => {
    if (!chatInput.trim() || !currentResult) return

    const userMessage = chatInput.trim()
    setChatMessages(prev => [...prev, { role: 'user', content: userMessage }])
    setChatInput('')
    setChatLoading(true)

    const contextMessage = `Previous design brief: ${formData.projectName} (${formData.industry}) for ${formData.targetAudience}. Mood: ${formData.moods.join(', ')}. User question: ${userMessage}`

    const result = await callAIAgent(contextMessage, AGENT_ID)

    if (result.success && result.response.status === 'success') {
      const newResult = result.response.result as DesignConceptResult
      setCurrentResult(newResult)
      setChatMessages(prev => [...prev, {
        role: 'assistant',
        content: 'I\'ve updated the design concepts based on your feedback. Check out the refined palettes, themes, and styles!'
      }])
    }

    setChatLoading(false)
  }

  const handleNewBrief = () => {
    setFormData({
      projectName: '',
      description: '',
      industry: '',
      targetAudience: '',
      moods: [],
      inspirationNotes: ''
    })
    setCurrentResult(null)
    setChatMessages([])
    setActiveScreen('brief')
  }

  const handleCopyHex = (hex: string) => {
    copyToClipboard(hex)
    setCopiedHex(hex)
    setTimeout(() => setCopiedHex(null), 2000)
  }

  const filteredConcepts = savedConcepts.filter(concept =>
    concept.projectName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    concept.industry.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-white">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
        <div className="px-8 py-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-blue-500 rounded-lg flex items-center justify-center">
              <FiPalette className="text-white text-xl" />
            </div>
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
                DesignSpark
              </h1>
              <p className="text-xs text-gray-500">Creative Design Concept Generator</p>
            </div>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar Navigation */}
        <aside className="w-64 bg-white border-r border-gray-200 min-h-[calc(100vh-73px)] p-4">
          <nav className="space-y-2">
            <button
              onClick={() => setActiveScreen('brief')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${
                activeScreen === 'brief'
                  ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <FiFileText className="text-xl" />
              <span className="font-medium">Design Brief</span>
            </button>
            <button
              onClick={() => setActiveScreen('results')}
              disabled={!currentResult}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${
                activeScreen === 'results'
                  ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white'
                  : currentResult
                  ? 'text-gray-700 hover:bg-gray-100'
                  : 'text-gray-400 cursor-not-allowed'
              }`}
            >
              <FiLayers className="text-xl" />
              <span className="font-medium">Results</span>
            </button>
            <button
              onClick={() => setActiveScreen('library')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${
                activeScreen === 'library'
                  ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <FiBookmark className="text-xl" />
              <span className="font-medium">Library</span>
              {savedConcepts.length > 0 && (
                <Badge variant="secondary" className="ml-auto">{savedConcepts.length}</Badge>
              )}
            </button>
          </nav>
        </aside>

        {/* Main Content Area */}
        <main className="flex-1 p-8">
          {/* Screen 1: Design Brief Input */}
          {activeScreen === 'brief' && (
            <div className="max-w-3xl mx-auto">
              <div className="mb-8">
                <h2 className="text-3xl font-bold text-gray-900 mb-2">Create Design Brief</h2>
                <p className="text-gray-600">Tell us about your project to generate creative design concepts</p>
              </div>

              <Card className="shadow-lg border-0">
                <CardContent className="p-8 space-y-6">
                  {/* Project Name */}
                  <div className="space-y-2">
                    <Label htmlFor="projectName" className="text-base font-semibold">Project Name *</Label>
                    <Input
                      id="projectName"
                      placeholder="e.g., EcoBottle, TechStart, FashionHub"
                      value={formData.projectName}
                      onChange={(e) => setFormData(prev => ({ ...prev, projectName: e.target.value }))}
                      className="text-base"
                    />
                  </div>

                  {/* Description */}
                  <div className="space-y-2">
                    <Label htmlFor="description" className="text-base font-semibold">
                      Description *
                      <span className="text-sm text-gray-500 font-normal ml-2">
                        ({formData.description.length}/200)
                      </span>
                    </Label>
                    <Textarea
                      id="description"
                      placeholder="Brief description of your project..."
                      value={formData.description}
                      onChange={(e) => {
                        if (e.target.value.length <= 200) {
                          setFormData(prev => ({ ...prev, description: e.target.value }))
                        }
                      }}
                      className="min-h-[100px] text-base resize-none"
                    />
                  </div>

                  {/* Industry */}
                  <div className="space-y-2">
                    <Label htmlFor="industry" className="text-base font-semibold">Industry *</Label>
                    <Select
                      value={formData.industry}
                      onValueChange={(value) => setFormData(prev => ({ ...prev, industry: value }))}
                    >
                      <SelectTrigger id="industry" className="text-base">
                        <SelectValue placeholder="Select industry" />
                      </SelectTrigger>
                      <SelectContent>
                        {INDUSTRIES.map(industry => (
                          <SelectItem key={industry} value={industry}>{industry}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Target Audience */}
                  <div className="space-y-2">
                    <Label htmlFor="targetAudience" className="text-base font-semibold">Target Audience *</Label>
                    <Input
                      id="targetAudience"
                      placeholder="e.g., College students aged 18-24, Tech professionals"
                      value={formData.targetAudience}
                      onChange={(e) => setFormData(prev => ({ ...prev, targetAudience: e.target.value }))}
                      className="text-base"
                    />
                  </div>

                  {/* Mood Selector */}
                  <div className="space-y-3">
                    <Label className="text-base font-semibold">Mood & Style *</Label>
                    <div className="flex flex-wrap gap-2">
                      {MOOD_OPTIONS.map(mood => (
                        <Badge
                          key={mood}
                          variant={formData.moods.includes(mood) ? 'default' : 'outline'}
                          className={`cursor-pointer px-4 py-2 text-sm transition-all ${
                            formData.moods.includes(mood)
                              ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white border-0'
                              : 'hover:bg-gray-100'
                          }`}
                          onClick={() => toggleMood(mood)}
                        >
                          {mood}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  {/* Inspiration Notes */}
                  <div className="space-y-2">
                    <Label htmlFor="inspirationNotes" className="text-base font-semibold">
                      Inspiration Notes <span className="text-gray-500 font-normal">(Optional)</span>
                    </Label>
                    <Textarea
                      id="inspirationNotes"
                      placeholder="Any specific inspirations, references, or additional details..."
                      value={formData.inspirationNotes}
                      onChange={(e) => setFormData(prev => ({ ...prev, inspirationNotes: e.target.value }))}
                      className="min-h-[80px] text-base resize-none"
                    />
                  </div>

                  {/* Generate Button */}
                  <Button
                    onClick={handleGenerateConcepts}
                    disabled={loading || !formData.projectName || !formData.description || !formData.industry || !formData.targetAudience || formData.moods.length === 0}
                    className="w-full bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600 text-white py-6 text-lg font-semibold"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        Generating Concepts...
                      </>
                    ) : (
                      'Generate Design Concepts'
                    )}
                  </Button>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Screen 2: Concept Results */}
          {activeScreen === 'results' && currentResult && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-150px)]">
              {/* Left Column: Generated Concepts (2/3 width) */}
              <div className="lg:col-span-2">
                <ScrollArea className="h-full pr-4">
                  <div className="space-y-6">
                    {/* Header Actions */}
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h2 className="text-3xl font-bold text-gray-900">{formData.projectName}</h2>
                        <p className="text-gray-600">Design Concepts</p>
                      </div>
                      <div className="flex gap-2">
                        <Button onClick={saveToLibrary} variant="outline" className="gap-2">
                          <FiSave />
                          Save to Library
                        </Button>
                        <Button onClick={handleNewBrief} variant="outline">
                          New Brief
                        </Button>
                      </div>
                    </div>

                    {/* Color Palettes */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <FiPalette className="text-purple-500" />
                          Color Palettes
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-6">
                        {currentResult.color_palettes.map((palette, idx) => (
                          <div key={idx} className="space-y-3">
                            <div>
                              <h3 className="font-semibold text-lg">{palette.name}</h3>
                              <p className="text-sm text-gray-600 italic">{palette.mood}</p>
                            </div>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                              {palette.colors.map((color, colorIdx) => (
                                <div key={colorIdx} className="space-y-2">
                                  <div
                                    className="h-20 rounded-lg shadow-md cursor-pointer relative group"
                                    style={{ backgroundColor: color.hex }}
                                    onClick={() => handleCopyHex(color.hex)}
                                  >
                                    <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-10 rounded-lg transition-all flex items-center justify-center">
                                      {copiedHex === color.hex ? (
                                        <FiCheckCircle className="text-white text-2xl" />
                                      ) : (
                                        <FiCopy className="text-white text-xl opacity-0 group-hover:opacity-100 transition-opacity" />
                                      )}
                                    </div>
                                  </div>
                                  <div>
                                    <p className="font-medium text-sm">{color.name}</p>
                                    <p className="text-xs text-gray-600 font-mono">{color.hex}</p>
                                    <p className="text-xs text-gray-500 mt-1">{color.usage}</p>
                                  </div>
                                </div>
                              ))}
                            </div>
                            {idx < currentResult.color_palettes.length - 1 && <Separator />}
                          </div>
                        ))}
                      </CardContent>
                    </Card>

                    {/* Theme Direction */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <FiLayers className="text-blue-500" />
                          Theme Direction
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div>
                          <h3 className="font-semibold text-xl mb-2">{currentResult.theme_direction.primary_theme}</h3>
                          <p className="text-gray-700 leading-relaxed">{currentResult.theme_direction.description}</p>
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-gray-600 mb-2">Mood Board Keywords</p>
                          <div className="flex flex-wrap gap-2">
                            {currentResult.theme_direction.mood_board_keywords.map((keyword, idx) => (
                              <Badge key={idx} variant="secondary">{keyword}</Badge>
                            ))}
                          </div>
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-gray-600 mb-2">Inspirations</p>
                          <ul className="list-disc list-inside space-y-1 text-gray-700">
                            {currentResult.theme_direction.inspirations.map((inspiration, idx) => (
                              <li key={idx}>{inspiration}</li>
                            ))}
                          </ul>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Visual Style */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <FiImage className="text-green-500" />
                          Visual Style
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div>
                          <h3 className="font-semibold text-lg mb-2">{currentResult.visual_style.style_name}</h3>
                          <p className="text-gray-700 italic">{currentResult.visual_style.atmosphere}</p>
                        </div>
                        <div className="grid md:grid-cols-2 gap-4">
                          <div>
                            <p className="text-sm font-semibold text-gray-600 mb-2">Characteristics</p>
                            <ul className="list-disc list-inside space-y-1 text-sm text-gray-700">
                              {currentResult.visual_style.characteristics.map((char, idx) => (
                                <li key={idx}>{char}</li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-gray-600 mb-2">Key Elements</p>
                            <ul className="list-disc list-inside space-y-1 text-sm text-gray-700">
                              {currentResult.visual_style.key_elements.map((element, idx) => (
                                <li key={idx}>{element}</li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Sketch Descriptions */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <FiImage className="text-orange-500" />
                          Design Sketches
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        {currentResult.sketch_descriptions.map((sketch, idx) => (
                          <div key={idx} className="border rounded-lg p-4 space-y-3">
                            <div className="flex items-start gap-3">
                              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center text-white font-bold flex-shrink-0">
                                {sketch.sketch_number}
                              </div>
                              <div className="flex-1">
                                <h3 className="font-semibold text-lg">{sketch.title}</h3>
                                <p className="text-gray-700 mt-2">{sketch.description}</p>
                              </div>
                            </div>
                            <div>
                              <p className="text-sm font-semibold text-gray-600 mb-1">Elements</p>
                              <div className="flex flex-wrap gap-1">
                                {sketch.elements.map((element, elemIdx) => (
                                  <Badge key={elemIdx} variant="outline" className="text-xs">{element}</Badge>
                                ))}
                              </div>
                            </div>
                            <div className="bg-gray-50 rounded p-3">
                              <p className="text-sm font-semibold text-gray-600 mb-1">Layout Notes</p>
                              <p className="text-sm text-gray-700">{sketch.layout_notes}</p>
                            </div>
                          </div>
                        ))}
                      </CardContent>
                    </Card>

                    {/* Typography */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <FiType className="text-indigo-500" />
                          Typography
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid md:grid-cols-2 gap-4">
                          <div>
                            <p className="text-sm font-semibold text-gray-600 mb-3">Heading Fonts</p>
                            <div className="space-y-3">
                              {currentResult.typography.heading_fonts.map((font, idx) => (
                                <div key={idx} className="border rounded p-3">
                                  <p className="font-bold text-lg">{font.font_name}</p>
                                  <p className="text-xs text-gray-600 mt-1">{font.usage}</p>
                                  <p className="text-xs text-gray-500 mt-1 italic">{font.characteristics}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-gray-600 mb-3">Body Fonts</p>
                            <div className="space-y-3">
                              {currentResult.typography.body_fonts.map((font, idx) => (
                                <div key={idx} className="border rounded p-3">
                                  <p className="font-bold text-lg">{font.font_name}</p>
                                  <p className="text-xs text-gray-600 mt-1">{font.usage}</p>
                                  <p className="text-xs text-gray-500 mt-1 italic">{font.characteristics}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                        <div className="bg-blue-50 rounded p-4">
                          <p className="text-sm font-semibold text-gray-700 mb-2">Pairing Rationale</p>
                          <p className="text-sm text-gray-700">{currentResult.typography.font_pairing_rationale}</p>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Actionable Steps */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <FiCheckCircle className="text-green-500" />
                          Implementation Steps
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-3">
                          {currentResult.actionable_steps.map((step, idx) => (
                            <div key={idx} className="flex gap-4 border-l-4 border-purple-500 pl-4 py-3">
                              <div className="flex-shrink-0">
                                <div className="w-8 h-8 rounded-full bg-purple-100 text-purple-600 flex items-center justify-center font-bold text-sm">
                                  {step.step_number}
                                </div>
                              </div>
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-1">
                                  <h4 className="font-semibold">{step.action}</h4>
                                  <Badge variant={step.priority === 'High' ? 'default' : 'secondary'} className="text-xs">
                                    {step.priority}
                                  </Badge>
                                  <Badge variant="outline" className="text-xs">{step.phase}</Badge>
                                </div>
                                <p className="text-sm text-gray-700 mb-2">{step.description}</p>
                                <p className="text-xs text-gray-500">Estimated time: {step.estimated_time}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </ScrollArea>
              </div>

              {/* Right Column: Chat Panel (1/3 width) */}
              <div className="lg:col-span-1">
                <Card className="h-full flex flex-col shadow-lg">
                  <CardHeader className="border-b">
                    <CardTitle className="text-lg">Refine Concepts</CardTitle>
                    <CardDescription>Ask questions or request changes</CardDescription>
                  </CardHeader>
                  <ScrollArea className="flex-1 p-4">
                    <div className="space-y-4">
                      {chatMessages.map((msg, idx) => (
                        <div
                          key={idx}
                          className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-[85%] rounded-lg p-3 ${
                              msg.role === 'user'
                                ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white'
                                : 'bg-gray-100 text-gray-900'
                            }`}
                          >
                            <p className="text-sm">{msg.content}</p>
                          </div>
                        </div>
                      ))}
                      {chatLoading && (
                        <div className="flex justify-start">
                          <div className="bg-gray-100 rounded-lg p-3">
                            <Loader2 className="h-4 w-4 animate-spin text-gray-600" />
                          </div>
                        </div>
                      )}
                    </div>
                  </ScrollArea>
                  <div className="p-4 border-t">
                    <div className="flex gap-2">
                      <Input
                        placeholder="Ask about the design..."
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && handleChatSend()}
                        disabled={chatLoading}
                      />
                      <Button
                        onClick={handleChatSend}
                        disabled={!chatInput.trim() || chatLoading}
                        size="icon"
                        className="bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600"
                      >
                        <FiSend />
                      </Button>
                    </div>
                  </div>
                </Card>
              </div>
            </div>
          )}

          {/* Screen 3: Concept Library */}
          {activeScreen === 'library' && (
            <div>
              <div className="mb-8">
                <h2 className="text-3xl font-bold text-gray-900 mb-2">Concept Library</h2>
                <p className="text-gray-600">Browse and manage your saved design concepts</p>
              </div>

              {/* Search Bar */}
              <div className="mb-6">
                <div className="relative max-w-md">
                  <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <Input
                    placeholder="Search by project name or industry..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              {/* Concepts Grid */}
              {filteredConcepts.length === 0 ? (
                <Card className="p-12 text-center">
                  <div className="flex flex-col items-center gap-4">
                    <FiBookmark className="text-6xl text-gray-300" />
                    <div>
                      <h3 className="text-xl font-semibold text-gray-900 mb-2">
                        {searchQuery ? 'No matching concepts' : 'No saved concepts yet'}
                      </h3>
                      <p className="text-gray-600">
                        {searchQuery ? 'Try a different search term' : 'Generate and save design concepts to build your library'}
                      </p>
                    </div>
                    {!searchQuery && (
                      <Button
                        onClick={() => setActiveScreen('brief')}
                        className="bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600"
                      >
                        Create New Brief
                      </Button>
                    )}
                  </div>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredConcepts.map((concept) => (
                    <Card
                      key={concept.id}
                      className="cursor-pointer hover:shadow-lg transition-shadow"
                      onClick={() => setSelectedConcept(concept)}
                    >
                      <CardHeader>
                        <CardTitle className="text-lg">{concept.projectName}</CardTitle>
                        <CardDescription>
                          {concept.industry} • {concept.targetAudience}
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-3">
                          <div className="flex flex-wrap gap-1">
                            {concept.moods.map((mood, idx) => (
                              <Badge key={idx} variant="secondary" className="text-xs">{mood}</Badge>
                            ))}
                          </div>
                          <div className="flex gap-1">
                            {concept.result.color_palettes[0]?.colors.slice(0, 5).map((color, idx) => (
                              <div
                                key={idx}
                                className="w-8 h-8 rounded"
                                style={{ backgroundColor: color.hex }}
                                title={color.name}
                              />
                            ))}
                          </div>
                          <p className="text-xs text-gray-500">
                            Saved {new Date(concept.timestamp).toLocaleDateString()}
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Concept Detail Modal */}
      <Dialog open={!!selectedConcept} onOpenChange={() => setSelectedConcept(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          {selectedConcept && (
            <>
              <DialogHeader>
                <DialogTitle className="text-2xl">{selectedConcept.projectName}</DialogTitle>
                <div className="flex gap-2 mt-2">
                  <Badge>{selectedConcept.industry}</Badge>
                  {selectedConcept.moods.map((mood, idx) => (
                    <Badge key={idx} variant="secondary">{mood}</Badge>
                  ))}
                </div>
              </DialogHeader>
              <div className="space-y-6 mt-4">
                {/* Color Palette Preview */}
                <div>
                  <h3 className="font-semibold text-lg mb-3">Color Palettes</h3>
                  {selectedConcept.result.color_palettes.map((palette, idx) => (
                    <div key={idx} className="mb-4">
                      <p className="text-sm font-medium mb-2">{palette.name}</p>
                      <div className="flex gap-2">
                        {palette.colors.map((color, colorIdx) => (
                          <div key={colorIdx} className="flex-1">
                            <div
                              className="h-16 rounded-lg shadow"
                              style={{ backgroundColor: color.hex }}
                            />
                            <p className="text-xs mt-1 font-medium">{color.name}</p>
                            <p className="text-xs text-gray-500">{color.hex}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Theme */}
                <div>
                  <h3 className="font-semibold text-lg mb-2">{selectedConcept.result.theme_direction.primary_theme}</h3>
                  <p className="text-sm text-gray-700">{selectedConcept.result.theme_direction.description}</p>
                </div>

                {/* Actions */}
                <div className="flex gap-2 pt-4 border-t">
                  <Button
                    onClick={() => {
                      setCurrentResult(selectedConcept.result)
                      setFormData({
                        projectName: selectedConcept.projectName,
                        description: '',
                        industry: selectedConcept.industry,
                        targetAudience: selectedConcept.targetAudience,
                        moods: selectedConcept.moods,
                        inspirationNotes: ''
                      })
                      setActiveScreen('results')
                      setSelectedConcept(null)
                    }}
                    className="bg-gradient-to-r from-purple-500 to-blue-500 hover:from-purple-600 hover:to-blue-600"
                  >
                    View Full Details
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => setSelectedConcept(null)}
                  >
                    Close
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
