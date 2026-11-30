# test-audit-runner-batch-069 実行Summary

- Task: test-audit-runner-batch-069
- Worker: slot-1
- Attempt: 78ac34cc-98b0-4afb-a73c-5a8dc477581e
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-20T06:42:30.867Z

## 実行結果

独立した静的監査の結果、対象は35個の静的 test 宣言から78件を登録する。主分類は A=77、U=1、B=C=D=E=F=0。A は確認できた境界・故障に基づく維持推奨であり、リポジトリ全体に完全な代替が存在しないことの証明ではない。テストは実行していない。実行状況とテスト価値は別軸で重なり得る。

## 変更Path

- なし

## 検証

- 静的閲覧: package.json、tsconfig.test.json、.github/workflows/ci.yml、対象テスト、fixture、関連要件および関連テスト: 完了。テスト・CI・実装コマンドは実行していない。

## Findings

- 報告（未検証）: 実行条件: package.json:15、package.json:21-23 と tsconfig.test.json:3-8 により対象はコンパイル後 unit glob に含まれる。.github/workflows/ci.yml:72-76 は通常の PR/main push で compile と unit を実行する。先行ステップ成功や self-hosted runner の可用性は前提であり、実際の CI 成功は未確認。skip/only や到達不能な CI 条件を対象宣言内に認めない。
- 報告（未検証）: 根拠: requirements/03-request-contract.md:68-90,171-177 は会話・Evidence・Map・最小権限・再送安全性を要求する。tests/fixtures/request-intake-provider.ts:31-76 は本物の子プロセスで入力と context を検査する合成 provider であり、実際の AI の判断能力は検証しない。
- 報告（未検証）: tests/unit/request-intake-conversation.test.ts:63 A ×2: CODEX、CLAUDE_CODE の各「Japanese prose adjacent...」。許可 repository 名と日本語の隣接文字列は保持し、../secret は PAYLOAD_INVALID で停止。
- 報告（未検証）: tests/unit/request-intake-conversation.test.ts:155 A ×6: provider=[CODEX,CLAUDE_CODE] × name=[greeting CONTINUE,deficient CLARIFYING,complete CONTRACT_DRAFT]。各 decision と本文の配送、再起動後の完全 replay、実行1回、context/progress 非送信を検査。
- 報告（未検証）: tests/unit/request-intake-conversation.test.ts:172 A ×1: CLI REQUEST_ANSWER の保存済み履歴・questionId と draft decision を維持する。
- 報告（未検証）: tests/unit/request-intake-conversation.test.ts:192 A ×1: version 1 と2の指示・metadata、evidenceRefs=[] と [intake-evidence] の両方を単一テスト内で確認し、子プロセスで context を検証する。内部ループは追加登録ではない。
- 報告（未検証）: tests/unit/request-intake-conversation.test.ts:218 A ×1: 未提供 evidence の invented-evidence、goal 文章、src/module.ts、map node を parser が拒否し、invented-evidence は実配送でも停止する。4入力は内部ループ。
- 報告（未検証）: tests/unit/request-intake-conversation.test.ts:238 A ×1: provider 2種を単一テスト内で実行。Map・reference-only の成功と replay、analysis 欠落、secret/absolute path/foreign node/stale map、5種類の危険文章、同意取消、対象 repository 不正、隔離 cwd と cleanup を検査。各内部反復は独立登録ではない。
- 報告（未検証）: tests/unit/request-intake-conversation.test.ts:318 A ×2: provider=[CODEX,CLAUDE_CODE]。40ノードの末尾を読み出した draft、追加 context、隔離 cwd の削除を検証。
- 報告（未検証）: tests/unit/request-intake-conversation.test.ts:344 A ×1: Claude structured_output 成功と error subtype 拒否を parser 境界で検証。
- 報告（未検証）: tests/unit/request-intake-conversation.test.ts:364 A ×10: badOutputs=[foreign full result,free text,broken JSON,missing decision,mixed decision,context echo,secret in decision,absolute path in decision,escaping reference,foreign repository]。各合成 provider 出力を installed 経路で SAFE_STOPPED・実行1回とする。Object.hasOwn(result,"requestIntakeDecision") は result 直下しか確認せず、payload 内の漏出単独を検出する assertion ではないが、status assertion は意味を持つ。
- 報告（未検証）: tests/unit/request-intake-conversation.test.ts:373 A ×1: 通常の相対ファイル成功と、repository 外を指す symlink の拒否。
- 報告（未検証）: tests/unit/request-intake-conversation.test.ts:383 A ×1: 空 allowlist では CONTINUE/CLARIFYING が neutral cwd で成功し、draft と repository 参照が停止する。出力2種の反復は単一登録。
- 報告（未検証）: tests/unit/request-intake-conversation.test.ts:396 A ×1: full result の foreign operationId、requestVersion、answer questionId 不一致を parser で拒否。
- 報告（未検証）: tests/unit/request-intake-conversation.test.ts:406 A ×1: 模擬 HTTP の CLI claim、authorization header、serialized delivery と完全 replay、provider 一回を検証。実ネットワーク境界ではない。
- 報告（未検証）: tests/unit/request-intake-conversation.test.ts:435 A ×4: invalidation=[owner,registration,stale delivery,context-free CLI]。各不正 claim で SAFE_STOPPED かつ provider 呼出し0回。
- 報告（未検証）: tests/unit/request-intake-conversation.test.ts:449 A ×4: provider=[CODEX,CLAUDE_CODE] × decision=[CONTINUE,CLARIFYING]。同意取消後の neutral cwd、旧 root 読取不可、1回の正常応答。
- 報告（未検証）: tests/unit/request-intake-conversation.test.ts:458 A ×2: provider=[CODEX,CLAUDE_CODE]。有効な同意で実 repository cwd と marker が選択される。
- 報告（未検証）: tests/unit/request-intake-conversation.test.ts:467 A ×4: provider=[CODEX,CLAUDE_CODE] × output=[repository path を含む CONTINUE,CONTRACT_DRAFT]。同意取消後、neutral 実行は観測されるが repository 依存の出力は停止し decision を送らない。
- 報告（未検証）: tests/unit/request-intake-conversation.test.ts:479 A ×1: 連続する別 claim の間の同意取消後、旧 execution root を再利用しない。
- 報告（未検証）: tests/unit/request-intake-conversation.test.ts:490 A ×1: context の foreign requestId が claim で拒否され、直接 local intake が claim を迂回できず、provider は未実行。
- 報告（未検証）: tests/unit/request-intake-conversation.test.ts:501 A ×2: invalidation=[stop,session]。context 準備中の停止・世代変更により最終出力を fence し、stop では provider 未実行も確認。
- 報告（未検証）: tests/unit/request-intake-conversation.test.ts:518 A ×1: intake context のない legacy reply を受け、再起動後 DUPLICATE とし再実行しない。互換性を確認しており F とはしない。
- 報告（未検証）: tests/unit/request-intake-conversation.test.ts:525 A ×1: 同じ idempotency key で conversation sequence を変更すると再起動後も拒否し二重実行しない。
- 報告（未検証）: tests/unit/request-intake-conversation.test.ts:534 A ×1: CODEX 子プロセスの出力サイズ上限超過で停止し、実行は1回。
- 報告（未検証）: tests/unit/request-intake-conversation.test.ts:541 A ×1: Claude の既定実行引数が read-only tools と空の strict MCP 設定を指定する。子プロセス fixture が argv を検査するセキュリティ境界。
- 報告（未検証）: tests/unit/request-intake-conversation.test.ts:559 U ×1: Claude adapter は approved-plan proposal を含む raw output を SAFE_STOPPED とする。一方 :624 では同形の proposal を parser 経由の成功 result として supervisor に供給できる。adapter 側 raw envelope の契約差や現行の互換性をこの監査では確定できず、obsolete や必須とは断定しない。
- 報告（未検証）: tests/unit/request-intake-conversation.test.ts:580 A ×1: provider の context 準備中に registration が失効した場合、成功配送を防止。
- 報告（未検証）: tests/unit/request-intake-conversation.test.ts:592 A ×1: active 子プロセスを stop し structured success を送らない。
- 報告（未検証）: tests/unit/request-intake-conversation.test.ts:602 A ×1: 同時 exact claims が同一 delivery に収束し provider 実行を1回に留める。
- 報告（未検証）: tests/unit/request-intake-conversation.test.ts:612 A ×1: 送信失敗後、再起動 retry で durable decision を完全 replay し provider を再実行しない。
- 報告（未検証）: tests/unit/request-intake-conversation.test.ts:624 A ×1: approved proposal 成功結果を supervisor の同一 claim に replay し respond は1回。宣言名の journal replay と異なり、このテストは明示的な file journal や restart を構成していない。
- 報告（未検証）: tests/unit/request-intake-conversation.test.ts:644 A ×1: intake 指示中で Map 未解析、draft 未確定、confirmed map 不可、理由不明と内部ラベル非公開・自動再解析禁止の6条件を検査。tests/unit/request-impact-analysis.test.ts:83 は同文だが別の REQUEST_IMPACT_ANALYSIS_INSTRUCTION を対象とするため同一境界の代替とは扱わない。
- 報告（未検証）: tests/unit/request-intake-conversation.test.ts:671 A ×16: provider=[CODEX,CLAUDE_CODE] × name=[invalid contract field,missing contract field,invalid contract structure,conflicting scope,foreign evidence reference,foreign resolved question,malformed JSON,unknown secret field]。それぞれ SAFE_STOPPED/PAYLOAD_INVALID、対応する whitelist metadata、payload・秘密値・raw 内容の非送信を検査。
- 報告（未検証）: tests/unit/request-intake-conversation.test.ts:686 A ×2: provider=[CODEX,CLAUDE_CODE]。保存回答、literal Next.js 動的 path、graph symbol と NO_CHANGE repository を含む最小 draft の厳密保持。
- 報告（未検証）: tests/unit/request-intake-conversation.test.ts:722 A ×1: intake 指示における対象/禁止 scope、重複、FILE/DIRECTORY と graph node、解決質問、前提条件、動的 path と改行の要件を検査。固定文言に依存するがモデルへ送る指示自体は利用者フロー上の入力であり、単なる private mock 順序ではない。
- 報告（未検証）: tests/unit/request-intake-conversation.test.ts:736 A ×1: parser 例外の reference、unrelated cause、proxy、message getter、descriptor proxy、cause getter の6値を単一登録内で反復。SAFE_STOPPED/RUNNER_UNAVAILABLE、偽 validationFailure 不在、getter 未実行を検査。
- 報告（未検証）: B/E 判定なし: 他の scope/impact parser テストは存在するが、同一入力・観測結果・故障と installed provider 境界まで一致する代替を確認できなかった。子プロセス利用だけで E とはしない。D 判定なしは静的な CI 選択条件に関するもので、実行成功や全 assertion の十分性を意味しない。
- 報告（未検証）: baseline: 提供された会話開始時 git 状態は commit ceec19c の表示で指定 baseline ceec19caf5a86c11c8bd5c9709473338aa5586ae と短縮表示上は整合する。現在の完全 SHA や開始後の変更は独立検証していない。

## Follow-up

- :559 の adapter の raw output 契約と :624 の成功 proposal の互換性を確認し、U を再分類する。
- 必要なら :364 の非漏出 assertion を payload・送信 delivery 全体に対して検討する。
