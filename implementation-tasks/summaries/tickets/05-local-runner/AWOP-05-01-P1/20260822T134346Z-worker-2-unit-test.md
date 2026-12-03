# AWOP-05-01-P1 Unit Test 実行Summary

- Task: `AWOP-05-01-P1 Unit Test`
- Agent / Run: `worker-2` / `w2-awop-05-01-p1-unit-test`
- 状態: `completed`
- 更新時刻: `2026-08-22T13:43:46Z`
- Base Commit: `e53b41f399d88a729c16ea74def23ef68a2dc07d`
- Result Commit: `未Commit`

## 対象と前提

- 担当した範囲: 既存 process-group Spike の入力検証、signal 境界、grace／force window、停止済み group の冪等判定、Release blocker 判定を Unit Test で検証した。
- 対象外: Spike 実装、既存 Integration Test、Production Runner、Ticket 本文、共通設定、外部 Repository／Service。
- 作業上の前提: 実 process を使う graceful／force ケースは合成 Node command だけを起動し、各 group を afterEach cleanup で停止する。macOS 以外は既存の `macos-required` 判定を pass と扱わない。

## 実行結果

- 空 command、非文字列 argument、未対応 signal、current process の signal を拒否することを確認した。
- 負の grace／force／polling window と不正な process wait window を拒否することを確認した。
- SIGTERM を処理する process は猶予内に `SAFE_STOP`、SIGTERM を無視する process は force window 後に SIGKILL で `SAFE_STOP` となることを確認した。
- 停止済み group の再停止は `SAFE_STOP`、既知 survivor の分類は `RELEASE_BLOCKER` となることを確認した。
- macOS 外では `runSimpleProcessGroupSpike` の `RELEASE_BLOCKER`／`macos-required` 判定を確認する条件付きテストを追加した。実行環境が macOS のため当該テストは skip された。

## 変更ファイル

- `tests/unit/awop-05-01-process-control.test.mjs`: process 停止 Policy の Unit Test。実 process を使うケースは group PID を追跡し、afterEach で cleanup。
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-01-P1/20260822T134346Z-worker-2-unit-test.md`: 本 Summary。

## 検証

| Commandまたは確認 | 結果 | 補足 |
| --- | --- | --- |
| `node --test tests/unit/awop-05-01-process-control.test.mjs` | 成功 | 6 tests passed、macOS 外判定テスト 1件は macOS 上のため skip。 |
| `node --check tests/unit/awop-05-01-process-control.test.mjs` | 成功 | Unit Test の構文を確認。 |
| `npm exec -- eslint tests/unit/awop-05-01-process-control.test.mjs` | 成功 | 対象 Unit Test を lint。 |
| `npm run build:runner` | 成功 | 既存 Runner TypeScript build。 |
| `git diff --check` | 成功 | 空白 Error なし。 |

## 共有事項

### 確定事項

- Unit Test は Spike の public function を通して、Policy の入力・signal・window・safe stop・Release blocker の境界を局所的に検証する。
- SIGTERM 無視 fixture は起動後に安定待ちを置いてから停止し、signal handler 登録前の race で force 判定を誤らないようにした。
- 実 process group と既知 PID は afterEach cleanup で停止し、外部 command、外部 service、利用者データを使っていない。

### 仮定

- Unit Test の実 process は既存 Spike と同じ macOS・同一ユーザー境界で十分とし、別ユーザーの `EPERM` を直接生成する試験は後続の実機検証へ残す。

### 未確認事項

- macOS 以外での実際の Node Test 実行結果。コード上は既存 `macos-required` を `RELEASE_BLOCKER` として確認する条件付きテストである。
- 別 macOS 版、Node.js 24 系、権限外 group の signal、Production Runner への接続。

## BlockerとRisk

- Blocker: なし。
- Risk: この Unit Test は既存 Spike の契約に依存するため、Spike の public function や status reason を変更する場合は同時に更新が必要である。実機の `EPERM` と macOS 版差異は Unit Test だけでは証明しない。

## 次のAction

- Coordinator は本 Unit Test と既存 Integration Test／Spike Summaryを合わせて AWOP-05-01-P1 の受入を再判定する。
- `AWOP-05-08` 以降で同じ safe stop／Release blocker 契約を Production Runner の group tracking、Cancel、Timeout、Lease 失効へ接続する。

## Evidence

- `tests/unit/awop-05-01-process-control.test.mjs`
- `scripts/spikes/awop-05-01-process-control/index.mjs`
- Unit Test: `process-group input validation rejects empty commands and non-string arguments`
- Unit Test: `a process that honors SIGTERM stops inside the grace window`
- Unit Test: `a SIGTERM-ignoring process uses the force window and SIGKILL`
- Unit Test: `a stopped group is idempotently classified as safe, while a known survivor is a release blocker`
