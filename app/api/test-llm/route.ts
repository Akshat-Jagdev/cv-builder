import { NextResponse } from 'next/server';
import { llm } from '@/lib/llm';

export async function GET() {
  try {
    const result = await llm.generate('Say "LLM Connection Successful!"');
    return NextResponse.json({
      success: true,
      message: result.text,
      provider: llm.provider,
      model: llm.model
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({
      success: false,
      error: errorMessage
    }, { status: 500 });
  }
}
