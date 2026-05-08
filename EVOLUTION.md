# EVOLUTION

## 1. 你如何实现提示功能？

提示功能分为两个层次：候选提示和下一步提示。

- 在 `src/domain/index.js` 的 `Sudoku` 里新增了 `getCandidates(row, col)`，它会返回指定空格的候选数集合。实现逻辑为：
  1. 如果格子已经有值，返回空数组；
  2. 否则检查该格所在的行、列、3x3宫内已有数字；
  3. 返回 1-9 中不在这些已用数字里的候选值。
- 同样在 `Sudoku` 中新增了 `isValid()`，用于检测当前盘面是否有行/列/宫冲突。
- 在 `Game` 里新增 `getHint()`：
  - `candidates` 候选提示：扫描第一个空格并返回它的候选集合；
  - `nextMove` 下一步提示：扫描整个盘面，找到候选集合长度为 1 的格子并返回该推定填数。

因此提示功能在领域层不是 UI 临时拼接，而是通过对象接口提供。

## 2. 你认为提示功能更属于 `Sudoku` 还是 `Game`？为什么？

我认为提示能力的基础逻辑属于 `Sudoku`，但高层提示接口由 `Game` 提供。

- `Sudoku` 负责“局面计算”能力：候选数计算和盘面有效性检查，因这些都依赖当前局面的具体数字。
- `Game` 负责“会话上下文”与“提示整合”能力：将 `Sudoku.getCandidates` 和 `Sudoku.isValid` 组合成 `getHint()`，并对外提供统一接口。

这样可以保持对象边界清晰：`Sudoku` 是状态计算核心，`Game` 是用户操作与业务流程入口。

## 3. 你如何实现探索模式？

探索模式作为 `Game` 的一种新状态实现。

- 在 `src/domain/index.js` 的 `createGame` 中新增状态：
  - `inExploreMode`：是否处于探索模式；
  - `exploreCell`：记录当前探索的格子、已尝试值、当前值；
  - `failedStates`：记录失败盘面字符串，避免重复探索。
- 新增接口：
  - `enterExplore()`：选择第一个当前为空且候选数大于 1 的格子，进入探索模式；
  - `tryExploreGuess(value)`：尝试填入候选值，若盘面冲突则撤销并记录失败；
  - `backtrackExplore()`：撤销当前探索值，尝试下一个剩余候选值；若所有候选值都失败，则退出探索模式；
  - `isInExploreMode()`：检查当前是否处于探索状态。
- 冲突检测使用 `Sudoku.isValid()`，如果填数后判定无效，则认为探索失败并回滾该尝试。

## 4. 主局面与探索局面的关系是什么？

主局面和探索局面不是两个独立实体，而是同一个 `Sudoku` 盘面的两种使用状态。

- 主局面：正常游戏流程下，用户通过 `Game.guess()` 填写数字，并可执行 Undo/Redo。
- 探索局面：`Game` 进入探索模式后，在同一个 `Sudoku` 对象上临时尝试候选值。
- 回溯过程：探索模式并未创建额外盘面快照，而是通过尝试、冲突检测和撤销同一个 `Sudoku` 来实现分支搜索。

因此探索局面是主局面的状态扩展，它复用同一份盘面数据，避免额外快照开销。

## 5. 你的 history 结构在本次作业中是否发生了变化？

本次作业没有改变原有 `history` 的核心结构。

- 依旧使用 `Game` 中的 `undoStack` 和 `redoStack`，每条历史记录是 `{ row, col, oldValue, newValue }`。
- 这一结构仍然适合“单步撤销/重做”的语义，并且保持内存开销低。
- 探索模式的临时尝试没有纳入历史栈，冲突时只是回退当前填数；这样保持 `undo/redo` 语义仅针对用户明确的操作，而不是探索内部分支尝试。

## 6. Homework 1 中的哪些设计，在 Homework 2 中暴露了局限？

- `Game` 只支持简单的 `guess/undo/redo`，没有状态管理接口。Homework 2 需要“新模式”时，这点需要扩展。
- `Sudoku` 仅有 `peek` 和 `guess`，缺少候选计算和有效性检查，使得提示和探索功能只能在 UI 或外部适配层硬编码。
- `Game.toJSON()` 只保存盘面，没有会话状态；如果需要完整恢复探索状态或历史分支，现有序列化设计需要扩展。

## 7. 如果重做一次 Homework 1，你会如何修改原设计？

如果重做，我会更早把 `Sudoku` 和 `Game` 的接口设计成“领域能力+会话能力”两层：

- `Sudoku` 提供纯粹的局面计算能力：`getGrid`、`peek`、`guess`、`getCandidates`、`isValid`、`clone`、`toJSON`。  
- `Game` 提供用户会话与操作语义：`guess`、`undo`、`redo`、`canUndo`、`canRedo`、`getHint`、`enterExplore`、`tryExploreGuess`、`backtrackExplore`、`toJSON`。  

同时，`Game` 的序列化应支持完整会话恢复，包括 `undoStack`、`redoStack` 和探索状态，这样未来功能演进时会更容易扩展。
