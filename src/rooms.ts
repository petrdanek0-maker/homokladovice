
import { supabase } from './supabase'
import { ensureAnonymousSession } from './auth'

export type GameRoom = {
  id: string
  room_code: string
  host_id: string
  rounds: 3 | 5
  status: 'waiting' | 'playing' | 'finished'
}

export type GamePlayer = {
  id: string
  room_id: string
  user_id: string
  display_name: string
  character_id: string | null
  is_ready: boolean
  position: number
  laps_completed: number
  buznaky: number
  votes: number
}


export async function createRoom(
  displayName: string,
  rounds: 3 | 5
) {
  await ensureAnonymousSession()

  const { data, error } = await supabase.rpc('create_game_room', {
    p_display_name: displayName.trim(),
    p_rounds: rounds
  })

  if (error) throw error

  const room = data?.[0]
 
  if (!room) {
    throw new Error('Místnost se nepodařilo vytvořit.')
  }


  return room as GameRoom
}


export async function joinRoom(
  roomCode: string,
  displayName: string
) {
  await ensureAnonymousSession()

  const { data, error } = await supabase.rpc('join_game_room', {
    p_room_code: roomCode.trim().toUpperCase(),
    p_display_name: displayName.trim()
  })

  if (error) throw error

  const result = data?.[0]
  if (!result) throw new Error('Místnost se nepodařilo najít.')

  return result
}

export async function getRoomPlayers(roomId: string) {
  const { data, error } = await supabase
    .from('game_players')
    .select('*')
    .eq('room_id', roomId)
    .order('joined_at')

  if (error) throw error

  return data as GamePlayer[]
}

export async function leaveRoom(roomId: string, userId: string) {
  const { error } = await supabase
    .from('game_players')
    .delete()
    .eq('room_id', roomId)
    .eq('user_id', userId)

  if (error) throw error
}

export function subscribeToRoom(
  roomId: string,
  onPlayersChanged: () => void
) {
  return supabase
    .channel(`room-${roomId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'game_players',
        filter: `room_id=eq.${roomId}`
      },
      onPlayersChanged
    )
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'game_rooms',
        filter: `id=eq.${roomId}`
      },
      onPlayersChanged
    )
    .subscribe()
}

export function subscribeToMovement(
  roomId: string,
  onMovement: (message: {
    userId: string
    from: number
    to: number
    roll: number
  }) => void
) {
  const channel = supabase.channel(`movement-${roomId}`)

  channel
    .on('broadcast', { event: 'player-movement' }, ({ payload }) => {
      onMovement(payload)
    })
    .subscribe()

  return channel
}

export async function broadcastMovement(
  roomId: string,
  message: {
    userId: string
    from: number
    to: number
    roll: number
  }
) {
  const channel = supabase.channel(`movement-${roomId}`)

  await channel.subscribe()

  await channel.send({
    type: 'broadcast',
    event: 'player-movement',
    payload: message,
  })

  await supabase.removeChannel(channel)
}

export async function selectCharacter(
  roomId: string,
  userId: string,
  characterId: string
) {
  const { error } = await supabase
    .from('game_players')
    .update({ character_id: characterId })
    .eq('room_id', roomId)
    .eq('user_id', userId)

  if (error) throw error
}
export async function setPlayerReady(
  roomId: string,
  userId: string,
  ready: boolean
) {
  const { error } = await supabase
    .from('game_players')
    .update({ is_ready: ready })
    .eq('room_id', roomId)
    .eq('user_id', userId)

  if (error) throw error
}
export async function getRoomHost(roomId: string) {
  const { data, error } = await supabase
    .from('game_rooms')
    .select('host_id')
    .eq('id', roomId)
    .single()

  if (error) throw error

  return data.host_id as string
}
export async function getRoomStatus(roomId: string) {
  const { data, error } = await supabase
    .from('game_rooms')
    .select('status')
    .eq('id', roomId)
    .single()

  if (error) throw error

  return data.status as GameRoom['status']
}

export async function getCurrentTurnIndex(roomId: string) {
  const { data, error } = await supabase
    .from('game_rooms')
    .select('current_turn_index')
    .eq('id', roomId)
    .single()

  if (error) throw error

  return data.current_turn_index as number
}

export async function setCurrentTurnIndex(
  roomId: string,
  _index: number
): Promise<number> {
  const { data, error } = await supabase.rpc('advance_turn', {
    p_room_id: roomId,
  })

  if (error) {
    console.error('RPC CHYBA:', error)
    throw error
  }

  console.log('RPC DATA:', data)

  if (typeof data !== 'number') {
    throw new Error(`RPC advance_turn vrátil neplatnou hodnotu: ${data}`)
  }

  return data
}

export async function startGame(roomId: string) {
  const { error } = await supabase
    .from('game_rooms')
    .update({ status: 'playing' })
    .eq('id', roomId)
    .eq('status', 'waiting')

  if (error) throw error
}

export async function returnToLobby(roomId: string) {
  const { error } = await supabase
    .from('game_rooms')
    .update({
      status: 'waiting',
      winner_id: null,
      trading_deadline: null,
    })
    .eq('id', roomId)

  if (error) throw error
}


export async function movePlayer(
  roomId: string,
  userId: string,
  newPosition: number
) {
  if (newPosition < 0 || newPosition > 29) {
    throw new Error('Neplatná pozice hráče.')
  }

  const { data: player, error: fetchError } = await supabase
    .from('game_players')
    .select('position, laps_completed')
    .eq('room_id', roomId)
    .eq('user_id', userId)
    .single()

  if (fetchError) throw fetchError

  const crossedStart = newPosition < player.position
  const lapsCompleted =
    (player.laps_completed ?? 0) + (crossedStart ? 1 : 0)

  const { error } = await supabase
    .from('game_players')
    .update({
      position: newPosition,
      laps_completed: lapsCompleted,
    })
    .eq('room_id', roomId)
    .eq('user_id', userId)

    if (error) throw error

  return lapsCompleted
}

export async function changeBuznaky(
  roomId: string,
  userId: string,
  amount: number
): Promise<number> {
  const { data, error } = await supabase.rpc('change_buznaky', {
    p_room_id: roomId,
    p_user_id: userId,
    p_amount: amount,
  })

  if (error) throw error

  return data as number
}


export async function transferBuznaky(
  roomId: string,
  targetUserId: string,
  amount: number
): Promise<void> {
  const { error } = await supabase.rpc('transfer_buznaky', {
    p_room_id: roomId,
    p_target_user_id: targetUserId,
    p_amount: amount,
  })

  if (error) throw error
}


export async function changeVotes(
  roomId: string,
  userId: string,
  amount: number
): Promise<number> {
  const { data, error } = await supabase.rpc('change_votes', {
    p_room_id: roomId,
    p_user_id: userId,
    p_amount: amount,
  })

  if (error) throw error

  return data as number
}

export type GameQuestion = {
  id: string
  created_by: string
  question_text: string
  question_type: 'yes_no' | 'open'
  is_active: boolean
  is_system: boolean
  created_at: string
}

export async function getGameQuestions(): Promise<GameQuestion[]> {
  const { data, error } = await supabase
    .from('game_questions')
    .select('*')
    .eq('is_active', true)
    .order('created_at', { ascending: false })

  if (error) throw error

  return data as GameQuestion[]
}

export async function createGameQuestion(
  userId: string,
  questionText: string,
  questionType: 'yes_no' | 'open'
): Promise<GameQuestion> {
  const { data, error } = await supabase
    .from('game_questions')
    .insert({
      created_by: userId,
      question_text: questionText,
      question_type: questionType,
    })
    .select()
    .single()

  if (error) throw error

  return data as GameQuestion
}

export async function deleteGameQuestion(questionId: string): Promise<void> {
  const { error } = await supabase
    .from('game_questions')
    .delete()
    .eq('id', questionId)

  if (error) throw error
}

export async function updateGameQuestion(
  questionId: string,
  questionText: string,
  questionType: 'yes_no' | 'open'
): Promise<void> {
  const { error } = await supabase
    .from('game_questions')
    .update({
      question_text: questionText,
      question_type: questionType,
    })
    .eq('id', questionId)

  if (error) throw error
}

export function getRandomGameQuestions(
  questions: GameQuestion[],
  count: number
): GameQuestion[] {
  const shuffled = [...questions]

  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }

  return shuffled.slice(0, count)
}

export type GameRoomQuestion = {
  id: string
  room_id: string
  space_number: number
  question_id: string
  question: GameQuestion
}

export async function getRoomQuestions(
  roomId: string
): Promise<GameRoomQuestion[]> {
  const { data, error } = await supabase
    .from('game_room_questions')
    .select(`
      id,
      room_id,
      space_number,
      question_id,
      question:game_questions (
        id,
        created_by,
        question_text,
        question_type,
        is_active,
        is_system,
        created_at
      )
    `)
    .eq('room_id', roomId)
    .order('space_number')

  if (error) throw error

  return data as unknown as GameRoomQuestion[]
}


export async function assignQuestionsToRoom(roomId: string) {
  const questionSpaces = [
    1, 2, 4, 5, 7, 8, 10, 11, 13, 14,
    16, 17, 19, 20, 22, 23, 25, 26, 28, 29,
  ]

  const { data: questions, error: questionsError } = await supabase
    .from('game_questions')
    .select('id')
    .eq('is_active', true)

  if (questionsError) throw questionsError

  if (!questions || questions.length < questionSpaces.length) {
    throw new Error('Není dostatek aktivních otázek pro herní plán.')
  }

  const shuffled = [...questions].sort(() => Math.random() - 0.5)
  const selectedQuestions = shuffled.slice(0, questionSpaces.length)

  const assignments = questionSpaces.map((spaceNumber, index) => ({
    room_id: roomId,
    space_number: spaceNumber,
    question_id: selectedQuestions[index].id,
  }))

  const { error: deleteError } = await supabase
    .from('game_room_questions')
    .delete()
    .eq('room_id', roomId)

  if (deleteError) throw deleteError

  const { error: insertError } = await supabase
    .from('game_room_questions')
    .insert(assignments)

  if (insertError) throw insertError
}

export type SavedGameState = {
  questionPhase: 'answer' | 'voting' | 'results' | null
  activeQuestionId: string | null
  submittedAnswerId: string | null
  submittedAnswerText: string
  submittedQuestionText: string
  answererId: string | null

  gamePhase?: 'playing' | 'final_trading' | 'finished'
  winnerId?: string | null
}


export async function saveGameState(
  roomId: string,
  gameState: SavedGameState
) {
  const existingState = await getSavedGameState(roomId)

  const mergedState = {
    ...(existingState ?? {}),
    ...gameState,
  }

  const { error } = await supabase
    .from('game_rooms')
    .update({ game_state: mergedState })
    .eq('id', roomId)

  if (error) throw error
}


export async function getSavedGameState(
  roomId: string
): Promise<SavedGameState | null> {
  const { data, error } = await supabase
    .from('game_rooms')
    .select('game_state')
    .eq('id', roomId)
    .single()

  if (error) throw error

  return data.game_state as SavedGameState | null
}

export async function getPlayerVote(
  answerId: string,
  voterId: string
): Promise<number | null> {
  const { data, error } = await supabase
    .from('answer_votes')
    .select('rating')
    .eq('answer_id', answerId)
    .eq('voter_id', voterId)
    .maybeSingle()

  if (error) throw error

  return data?.rating ?? null
}

export async function setRoomStatus(
  roomId: string,
  status: 'playing' | 'final_trading' | 'finished'
) {
  const { error } = await supabase
    .from('game_rooms')
    .update({ status })
    .eq('id', roomId)

  if (error) throw error
}

export async function startFinalTrading(roomId: string): Promise<string> {
  const { data, error } = await supabase.rpc('start_final_trading', {
    p_room_id: roomId,
  })

  if (error) throw error

  return data as string
}

export async function getTradingDeadline(
  roomId: string
): Promise<string | null> {
  const { data, error } = await supabase
    .from('game_rooms')
    .select('trading_deadline')
    .eq('id', roomId)
    .single()

  if (error) throw error

  return data.trading_deadline
}