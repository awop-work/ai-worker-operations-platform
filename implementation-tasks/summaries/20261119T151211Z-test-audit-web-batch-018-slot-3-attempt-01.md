# test-audit-web-batch-018 実行Summary

- Task: test-audit-web-batch-018
- Worker: slot-3
- Attempt: ea06d6e9-9902-4d9a-ada4-c8844066854e
- Outcome: completed
- Execution Repository: web
- Updated At: 2026-11-19T15:12:11.770Z

## 実行結果

独立した静的監査: tests/project-maps/logic.test.ts の test 宣言は14件、通常登録される runtime test も14件。分類は A=11、C=3、B/D/E/F/U=0。for ループは登録されたテスト内の assertion 反復であり、追加の runtime test を生成しない。実行状況と価値は重なり得るため、個別の検出不能な assertion は分類とは別に記載した。テスト実行・外部接続・ファイル変更はしていない。

## 変更Path

- なし

## 検証

- 静的読取: tests/project-maps/logic.test.ts、fixtures.ts、src/app/project-maps/project-maps-logic.ts、package.json、tsconfig.test*.json、.github/workflows/ci.yml、関連要件および代替テスト: 14宣言と内部反復を確認。実行禁止のためテスト・CI・ビルドは未実行。

## Findings

- 報告（未検証）: CI: package.json:16-17 の npm test は tests 直下の生成物のみ実行するが、tsconfig.test.json:10-14 は対象の .ts を dist-test/tests/project-maps/logic.test.js に出力する。続く .github/workflows/ci.yml:59-71 は render 用追加コンパイル後に dist-test/tests の2階層目以降の *.test.js を find し実行するため、先行手順成功時は本ファイルを実行対象に含む。条件付き skip は見当たらない。実際のCI成功・実行は未検証。
- 報告（未検証）: 根拠の例: requirements/08-maps.md:74-80 は相対パスと絶対パス非送信、同:130-146 は Repository 単位の表示・解析と Draft を要求する。Webのテストはクライアント境界の検証でありサーバー側認可を証明しない。
- 報告（未検証）: tests/project-maps/logic.test.ts:112 — A — Project Map parser keeps exact Version, nodes, relations, Evidence, and unconfirmed state: current map の version/node/relation/evidence/unconfirmed を保持、別 repository の空 graph を許容し、選択 repository と graph の不一致を拒否。複数境界を含む。
- 報告（未検証）: tests/project-maps/logic.test.ts:138 — A — Project Map parser distinguishes Draft-not-created and Empty invariants and rejects absolute paths: root null と空 Map の version 0 を区別し、file:/ 絶対パスと // server 形式を拒否。requirements/08-maps.md:78-80 の path 境界に関係。
- 報告（未検証）: tests/project-maps/logic.test.ts:176 — A — Project Map parser requires a Draft reference exactly while the Repository is in Draft review: DRAFT_REVIEW の draft 欠落とレビュー外の draft 存在をそれぞれ拒否する。
- 報告（未検証）: tests/project-maps/logic.test.ts:190 — A — Project Map parser rejects content without a selected Repository: 未選択かつ内容なしは許容し、draft/progress status、code graph、impact map を伴う3種類の入力を拒否する。内部反復であって登録3件ではない。
- 報告（未検証）: tests/project-maps/logic.test.ts:206 — C — Project Map parser rejects invalid selection before reading progress, after parsing draft: 不正な選択自体の拒否も確認するが、主たる assertion は Proxy の property descriptor 取得順と短絡順であり、JSON応答の公開結果ではなく内部実装に密着。挙動全体が無価値という意味ではない。
- 報告（未検証）: tests/project-maps/logic.test.ts:241 — A — Draft parser keeps Analysis Scope and analyzer metadata: draft version、INITIAL/REPOSITORY の scope と2パス、content 全体の保持を確認する。
- 報告（未検証）: tests/project-maps/logic.test.ts:252 — A — Initial analysis input requires read-only, branch, and a connected available Runner: 利用可能・接続済み Runner の成功、offline と Runner 不在を検証。ただし baseBranch=null と readOnly=false は共に runners=[] なので、各ガードが消えても Runner 不在で null となり、その2 assertion は該当ガードの故障を検出できない。これはテスト全体が D という意味ではない。
- 報告（未検証）: tests/project-maps/logic.test.ts:271 — A — Initial analysis start validates binding and preserves descriptor order and short circuits: binding の不正値と start 応答の outcome/project/repository/task/runner/mode/readOnly 不一致の拒否を確認。一方 Proxy による二度読みで変化した値と descriptor 順・短絡順は C 相当の内部詳細。assertion を分割して評価する余地がある。
- 報告（未検証）: tests/project-maps/logic.test.ts:315 — A — Analysis options rejects missing fields, fabricated candidates and mismatched condition identities: 正常・空・Runner未選択を受理し、必須値欠落、重複/未知 repository、選択と condition の ID 不整合、型不正を拒否。別 Runner や runnerId=null の開始入力も拒否する。
- 報告（未検証）: tests/project-maps/logic.test.ts:343 — C — Analysis options reads canonical descriptors once without invoking getters: getter を呼ばないことや accessor 値の拒否も含むが、主たる検出は Proxy descriptor の正確な読み順・回数。JSON API 応答では getter/Proxy は表現できず、内部詳細への依存が高い。
- 報告（未検証）: tests/project-maps/logic.test.ts:384 — C — Analysis options preflights nullable text before observing progress and selection: 不正入力の拒否に加え、progress と selection の property アクセスの前後関係・正確な順序を検証する内部順序テスト。実際のエラーは検出できても順序は公開結果とは別。
- 報告（未検証）: tests/project-maps/logic.test.ts:411 — A — Analysis status and API gate reasons have actionable Japanese copy: 6種類の表示状態と3種類の開始不可理由がユーザーに表示される日本語へ変換されることを検証。完全一致と部分一致の assertion を併用。
- 報告（未検証）: tests/project-maps/logic.test.ts:424 — A — Map last update uses the displayed Repository and Map kind, and stays absent for an unsaved Map: 別 repository の新しい日付を混ぜても選択対象の日付を返し、空 impactMap および空 codeGraph は null を返す。
- 報告（未検証）: tests/project-maps/logic.test.ts:434 — A — Repository progress uses the safe read DTO and treats legacy absence as null: absent/null の互換、非公開余分フィールドの除外、6種類の不正 progress および未選択で progress ありの拒否を確認。tests/project-maps/render.integration.test.ts:316-324 も progress を検証するが、parseAnalysisOptions 経由であり完全に同じ入力境界・結果ではないため B としない。
- 報告（未検証）: 内部反復パラメータ: :197 は未選択で draft あり、codeGraph あり、impactMap ありの3件。:279 は binding=[undefined, 空文字, 空白を含む文字列, slash を含む文字列, 42] の5件。:298 は [outcome INVALID, projectId other-project, repositoryId other-repository, taskId task-1, runnerId other-runner, analysisBindingId 空文字, analysisMode OTHER, readOnly false] の8件。
- 報告（未検証）: 内部反復パラメータ: :324-338 は13件: 空オブジェクト、selectedRepositoryId 欠落、Runner未選択で initial runnerId 欠落、repositories 空、重複 repository、未知 selectedRepositoryId、initialAnalysis 欠落、異なる initial repositoryId、initial runnerId 欠落/null/別ID、repositoryName 欠落と架空 repository、canStart 文字列。:442-447 は6件: binding 空、state ACTIVE、phase unknown、lastReportedAt today、startedAt 日付のみ、failureCode 非公開詳細。いずれも runtime test の追加登録はない。
- 報告（未検証）: 基準 commit 5583733c9cd364f7ea29028c2b09e6de6e3f7992 は依頼で指定されたもので、Git 履歴や現時点の HEAD は本環境の利用可能ツールでは独立検証していない。後続変更の証拠は確認していないが、基準との一致は未確認。

## Follow-up

- なし
