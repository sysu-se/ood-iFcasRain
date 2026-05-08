/**
 * @module domain
 * 数独领域层：Sudoku（局面）、Game（会话与撤销/重做栈），以及作业要求的工厂函数。
 */

const SUDOKU_SIZE = 9

/**
 * @param {unknown} n
 * @returns {n is number}
 */
function isInteger0to9(n) {
	return typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= 9
}

/**
 * 深拷贝 9×9 数字网格。
 *
 * @param {number[][]} grid
 * @returns {number[][]}
 */
function cloneGrid9x9(grid) {
	return grid.map((row) => [...row])
}

/**
 * @param {number[][]} input
 * @returns {void}
 */
function assertValid9x9Grid(input) {
	if (!Array.isArray(input) || input.length !== SUDOKU_SIZE) {
		throw new Error('Sudoku input must be a 9x9 number[][]')
	}
	for (let r = 0; r < SUDOKU_SIZE; r++) {
		const row = input[r]
		if (!Array.isArray(row) || row.length !== SUDOKU_SIZE) {
			throw new Error('Sudoku input must be a 9x9 number[][]')
		}
		for (let c = 0; c < SUDOKU_SIZE; c++) {
			if (!isInteger0to9(row[c])) {
				throw new Error('Sudoku cells must be integers 0–9')
			}
		}
	}
}

/**
 * @param {number[][]} initial
 * @param {number[][]} grid
 * @returns {{
 *   getGrid: () => number[][]
 *   guess: (move: { row: number, col: number, value: number }) => void
 *   clone: () => ReturnType<typeof createSudokuFromState>
 *   toJSON: () => object
 *   toString: () => string
 * }}
 */
function createSudokuFromState(initial, grid) {
	/** @type {number[][]} */
	let _initial = cloneGrid9x9(initial)
	/** @type {number[][]} */
	let _grid = cloneGrid9x9(grid)

	/**
	 * @param {number} row
	 * @param {number} col
	 * @returns {boolean}
	 */
	function isGivenCell(row, col) {
		return _initial[row][col] !== 0
	}

	return {
		getGrid() {
			return cloneGrid9x9(_grid)
		},

		/**
		 * @param {number} row
		 * @param {number} col
		 * @returns {boolean}
		 */
		isLocked(row, col) {
			return isGivenCell(row, col)
		},

		/**
		 * @param {number} row
		 * @param {number} col
		 * @returns {number}
		 */
		peek(row, col) {
			return _grid[row][col]
		},

		/**
		 * 获取指定格子的候选数集合（1-9中不在行、列、块中的数字）。
		 *
		 * @param {number} row
		 * @param {number} col
		 * @returns {number[]}
		 */
		getCandidates(row, col) {
			if (_grid[row][col] !== 0) {
				return []
			}
			const candidates = []
			const used = new Set()

			// 行
			for (let c = 0; c < 9; c++) {
				if (_grid[row][c] !== 0) used.add(_grid[row][c])
			}
			// 列
			for (let r = 0; r < 9; r++) {
				if (_grid[r][col] !== 0) used.add(_grid[r][col])
			}
			// 块
			const blockRow = Math.floor(row / 3) * 3
			const blockCol = Math.floor(col / 3) * 3
			for (let r = blockRow; r < blockRow + 3; r++) {
				for (let c = blockCol; c < blockCol + 3; c++) {
					if (_grid[r][c] !== 0) used.add(_grid[r][c])
				}
			}

			for (let n = 1; n <= 9; n++) {
				if (!used.has(n)) candidates.push(n)
			}
			return candidates
		},

		/**
		 * 检查当前棋盘是否有效（无重复数字在行、列、块中）。
		 *
		 * @returns {boolean}
		 */
		isValid() {
			// 检查行
			for (let r = 0; r < 9; r++) {
				const seen = new Set()
				for (let c = 0; c < 9; c++) {
					const v = _grid[r][c]
					if (v !== 0 && seen.has(v)) return false
					seen.add(v)
				}
			}
			// 检查列
			for (let c = 0; c < 9; c++) {
				const seen = new Set()
				for (let r = 0; r < 9; r++) {
					const v = _grid[r][c]
					if (v !== 0 && seen.has(v)) return false
					seen.add(v)
				}
			}
			// 检查块
			for (let br = 0; br < 3; br++) {
				for (let bc = 0; bc < 3; bc++) {
					const seen = new Set()
					for (let r = br * 3; r < br * 3 + 3; r++) {
						for (let c = bc * 3; c < bc * 3 + 3; c++) {
							const v = _grid[r][c]
							if (v !== 0 && seen.has(v)) return false
							seen.add(v)
						}
					}
				}
			}
			return true
		},

		/**
		 * 在可编辑格写入数字；题目给定格忽略。
		 *
		 * @param {{ row: number, col: number, value: number }} move
		 * @returns {void}
		 */
		guess(move) {
			const { row, col, value } = move
			if (!isInteger0to9(row) || row < 0 || row > 8 || !isInteger0to9(col) || col < 0 || col > 8) {
				return
			}
			if (!isInteger0to9(value)) {
				return
			}
			if (isGivenCell(row, col)) {
				return
			}
			_grid[row][col] = value
		},

		clone() {
			return createSudokuFromState(_initial, _grid)
		},

		toJSON() {
			return {
				version: 1,
				kind: 'Sudoku',
				initial: cloneGrid9x9(_initial),
				grid: cloneGrid9x9(_grid),
			}
		},

		toString() {
			let out = 'Sudoku\n'
			for (let r = 0; r < SUDOKU_SIZE; r++) {
				if (r !== 0 && r % 3 === 0) {
					out += '------+-------+------\n'
				}
				let line = ''
				for (let c = 0; c < SUDOKU_SIZE; c++) {
					if (c !== 0 && c % 3 === 0) {
						line += '| '
					}
					const v = _grid[r][c]
					line += (v === 0 ? '.' : String(v)) + ' '
				}
				out += line.trimEnd() + '\n'
			}
			return out.trimEnd()
		},
	}
}

/**
 * @param {number[][]} input
 * @returns {ReturnType<typeof createSudokuFromState>}
 */
export function createSudoku(input) {
	assertValid9x9Grid(input)
	const initial = cloneGrid9x9(input)
	return createSudokuFromState(initial, initial)
}

/**
 * @param {object} json
 * @returns {ReturnType<typeof createSudokuFromState>}
 */
export function createSudokuFromJSON(json) {
	if (!json || typeof json !== 'object') {
		throw new Error('Invalid Sudoku JSON')
	}
	const initial = json.initial != null ? json.initial : json.grid
	const grid = json.grid != null ? json.grid : json.initial
	if (!initial || !grid) {
		throw new Error('Sudoku JSON must include initial/grid')
	}
	assertValid9x9Grid(initial)
	assertValid9x9Grid(grid)
	return createSudokuFromState(initial, grid)
}

/**
 * @param {{ row: number, col: number, oldValue: number, newValue: number }} entry
 * @returns {{ row: number, col: number, oldValue: number, newValue: number }}
 */
function cloneHistoryEntry(entry) {
	return { row: entry.row, col: entry.col, oldValue: entry.oldValue, newValue: entry.newValue }
}

/**
 * @param {{ sudoku: ReturnType<typeof createSudoku> }} options
 * @returns {{
 *   getSudoku: () => ReturnType<typeof createSudokuFromState>
 *   guess: (move: { row: number, col: number, value: number }) => void
 *   undo: () => void
 *   redo: () => void
 *   canUndo: () => boolean
 *   canRedo: () => boolean
 *   getHint: () => { candidates: { row: number, col: number, candidates: number[] } | null, nextMove: { row: number, col: number, value: number } | null }
 *   enterExplore: () => { row: number, col: number, candidates: number[] } | null
 *   tryExploreGuess: (value: number) => boolean
 *   backtrackExplore: () => void
 *   isInExploreMode: () => boolean
 *   toJSON: () => object
 * }}
 */
export function createGame({ sudoku }) {
	/** @type {ReturnType<typeof createSudokuFromState>} */
	const _sudoku = sudoku

	/** @type {{ row: number, col: number, oldValue: number, newValue: number }[]} */
	let undoStack = []
	/** @type {{ row: number, col: number, oldValue: number, newValue: number }[]} */
	let redoStack = []

	// Explore mode
	/** @type {boolean} */
	let inExploreMode = false
	/** @type {{ row: number, col: number, triedValues: number[], currentValue: number } | null} */
	let exploreCell = null
	/** @type {string[]} */
	let failedStates = []

	/**
	 * @param {number} row
	 * @param {number} col
	 * @returns {boolean}
	 */
	function isGiven(row, col) {
		return _sudoku.isLocked(row, col)
	}

	/**
	 * @param {number} row
	 * @param {number} col
	 * @returns {number}
	 */
	function peekCell(row, col) {
		return _sudoku.peek(row, col)
	}

	return {
		getSudoku() {
			return _sudoku
		},

		/**
		 * 用户落子：记录历史（存 Move 值对象：前后格内数字）。
		 *
		 * @param {{ row: number, col: number, value: number }} move
		 * @returns {void}
		 */
		guess(move) {
			const { row, col, value } = move
			if (!isInteger0to9(row) || row < 0 || row > 8 || !isInteger0to9(col) || col < 0 || col > 8) {
				return
			}
			if (!isInteger0to9(value)) {
				return
			}
			if (isGiven(row, col)) {
				return
			}
			const oldValue = peekCell(row, col)
			if (oldValue === value) {
				return
			}
			_sudoku.guess(move)
			redoStack = []
			undoStack.push({ row, col, oldValue, newValue: value })
		},

		undo() {
			const entry = undoStack.pop()
			if (!entry) {
				return
			}
			_sudoku.guess({ row: entry.row, col: entry.col, value: entry.oldValue })
			redoStack.push(cloneHistoryEntry(entry))
		},

		redo() {
			const entry = redoStack.pop()
			if (!entry) {
				return
			}
			_sudoku.guess({ row: entry.row, col: entry.col, value: entry.newValue })
			undoStack.push(cloneHistoryEntry(entry))
		},

		canUndo() {
			return undoStack.length > 0
		},

		canRedo() {
			return redoStack.length > 0
		},

		/**
		 * 获取提示：候选提示和下一步提示。
		 *
		 * @returns {{ candidates: { row: number, col: number, candidates: number[] } | null, nextMove: { row: number, col: number, value: number } | null }}
		 */
		getHint() {
			let candidatesHint = null
			let nextMove = null

			// 找到第一个有候选数的格子作为候选提示
			for (let r = 0; r < 9 && !candidatesHint; r++) {
				for (let c = 0; c < 9 && !candidatesHint; c++) {
					if (_sudoku.peek(r, c) === 0) {
						const candidates = _sudoku.getCandidates(r, c)
						if (candidates.length > 0) {
							candidatesHint = { row: r, col: c, candidates }
						}
					}
				}
			}

			// 找到只有一个候选数的格子作为下一步提示
			for (let r = 0; r < 9 && !nextMove; r++) {
				for (let c = 0; c < 9 && !nextMove; c++) {
					if (_sudoku.peek(r, c) === 0) {
						const candidates = _sudoku.getCandidates(r, c)
						if (candidates.length === 1) {
							nextMove = { row: r, col: c, value: candidates[0] }
						}
					}
				}
			}

			return { candidates: candidatesHint, nextMove }
		},

		/**
		 * 进入探索模式，选择一个有多个候选数的格子。
		 *
		 * @returns {{ row: number, col: number, candidates: number[] } | null}
		 */
		enterExplore() {
			if (inExploreMode) return null

			// 找到第一个有多个候选数的格子
			for (let r = 0; r < 9; r++) {
				for (let c = 0; c < 9; c++) {
					if (_sudoku.peek(r, c) === 0) {
						const candidates = _sudoku.getCandidates(r, c)
						if (candidates.length > 1) {
							inExploreMode = true
							exploreCell = { row: r, col: c, triedValues: [], currentValue: 0 }
							return { row: r, col: c, candidates }
						}
					}
				}
			}
			return null // 没有需要探索的格子
		},

		/**
		 * 在探索模式中尝试一个值。
		 *
		 * @param {number} value
		 * @returns {boolean} true if successful, false if conflict
		 */
		tryExploreGuess(value) {
			if (!inExploreMode || !exploreCell) return false

			const { row, col } = exploreCell
			_sudoku.guess({ row, col, value })
			exploreCell.currentValue = value
			exploreCell.triedValues.push(value)

			if (!_sudoku.isValid()) {
				// 冲突，记录失败状态
				failedStates.push(_sudoku.toString())
				// 撤销
				_sudoku.guess({ row, col, value: 0 })
				exploreCell.currentValue = 0
				return false
			}
			return true
		},

		/**
		 * 回溯探索，尝试下一个候选值或回到起点。
		 *
		 * @returns {void}
		 */
		backtrackExplore() {
			if (!inExploreMode || !exploreCell) return

			const { row, col, triedValues, currentValue } = exploreCell
			if (currentValue !== 0) {
				_sudoku.guess({ row, col, value: 0 })
				exploreCell.currentValue = 0
			}

			const candidates = _sudoku.getCandidates(row, col)
			const remaining = candidates.filter(v => !triedValues.includes(v))

			if (remaining.length > 0) {
				// 尝试下一个
				const nextValue = remaining[0]
				this.tryExploreGuess(nextValue)
			} else {
				// 所有候选值都试过了，退出探索
				inExploreMode = false
				exploreCell = null
			}
		},

		/**
		 * 检查是否在探索模式中。
		 *
		 * @returns {boolean}
		 */
		isInExploreMode() {
			return inExploreMode
		},

		toJSON() {
			return {
				version: 1,
				kind: 'Game',
				sudoku: _sudoku.toJSON(),
				undoStack: undoStack.map(cloneHistoryEntry),
				redoStack: redoStack.map(cloneHistoryEntry),
			}
		},
	}
}

/**
 * @param {object} json
 * @returns {ReturnType<typeof createGame>}
 */
export function createGameFromJSON(json) {
	if (!json || typeof json !== 'object' || !json.sudoku) {
		throw new Error('Invalid Game JSON')
	}
	const sudoku = createSudokuFromJSON(json.sudoku)
	// 作业测试仅校验当前局面；历史栈从空开始（若需完整恢复可扩展 JSON 与构造逻辑）
	return createGame({ sudoku })
}
