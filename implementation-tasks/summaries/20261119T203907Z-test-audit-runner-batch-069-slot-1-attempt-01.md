# test-audit-runner-batch-069 実行Summary

- Task: test-audit-runner-batch-069
- Worker: slot-1
- Attempt: d89ff974-4fd5-4cdc-8c9c-23908cee3b6f
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-19T20:39:07.127Z

## 実行結果

静的監査: 35登録箇所、展開後78ケース。暫定分類はA 76、U 2、B–F 0。Aは対象ファイル内での契約・安全性・重要フローの検出価値を示す暫定評価であり、リポジトリ全体に重複がないことまでは検証できていないため、厳密なA/B/E判定は未完了。実行・変更なし。

## 変更Path

- なし

## 検証

- 静的閲覧: 対象test、fixture、package.json、CI workflow、該当要件: 実施。宣言と反復を手動照合。テストや実装は実行していない。

## Findings

- 報告（未検証）: CI: package.json:15,21-23 と .github/workflows/ci.yml:72-76 から、コンパイル成功後、このunitファイルはCIで実行対象。条件により必ず不実行となる根拠はない。実行可能性と検出価値は別軸で、重なりうる。実行結果は未確認。
- 報告（未検証）: 対象ファイルは tests/unit/request-intake-conversation.test.ts。以下の行番号はすべて同ファイル。生成パラメータを列挙し、1登録箇所内の反復は追加の登録ケースとして数えない。fixtureの実subprocessは合成providerであり、実AIの判断品質を検証しない（同:83-85、tests/fixtures/request-intake-provider.ts:21-76）。
- 報告（未検証）: 63 A ×2: provider=CODEX, CLAUDE_CODE。日本語とリポジトリ名を保持し、隣接する親ディレクトリ脱出をPAYLOAD_INVALIDで停止。
- 報告（未検証）: 155 A ×6: provider=CODEX, CLAUDE_CODE × output=greeting CONTINUE, deficient CLARIFYING, complete CONTRACT_DRAFT。構造化結果の保持、再起動後の同一配送・一回実行、内部情報非送信。
- 報告（未検証）: 172 A: CLI回答のquestionId、決定と履歴を保持。fixtureがシリアライズ済payloadを比較する。
- 報告（未検証）: 192 A: v1/v2のEvidence指示とv2メタデータ保持。単一ケース内で空参照・提供済みID参照を反復。
- 報告（未検証）: 218 A: 未提供Evidence拒否。単一ケース内でinvented-evidence、goal文字列、src/module.ts、map-nodeを検査し、実行経路でも停止・決定非送信。
- 報告（未検証）: 238 A: 1ケース内で両providerを反復。Mapと参照専用リポジトリ、再送、隔離cwd、明確化、同意取消を検査。さらにmissing analysis、secret、absolute path、foreign node、stale map、未知の相対パス、絶対パス、親移動、エンコード親移動、secretを拒否。複数異なる保証をまとめた重いケース。
- 報告（未検証）: 318 A ×2: provider=CODEX, CLAUDE_CODE。40ノードと長い会話の末尾ノード取得、追加context、draftの維持と隔離cwd削除。
- 報告（未検証）: 344 A: Claude structured_output成功解析とerror subtype拒否。
- 報告（未検証）: 364 A ×10: name=foreign full result, free text, broken JSON, missing decision, mixed decision, context echo, secret in decision, absolute path in decision, escaping reference, foreign repository。各々installed経路でSAFE_STOPPED・provider一回を確認。ただし同:368はresult直下のrequestIntakeDecisionを検査し、payload内部や送信データの非漏洩を直接証明しない。停止自体は検出できるためケース全体をDとはしない。
- 報告（未検証）: 373 A: 正規相対パスを受理し、別rootへ向くsymlinkを拒否。
- 報告（未検証）: 383 A: 空allowlistでCONTINUE/CLARIFYINGは中立cwdで受理、draftとpath参照は拒否。2出力の反復は1登録。
- 報告（未検証）: 396 A: operationId、requestVersion、回答questionIdの不一致拒否。
- 報告（未検証）: 406 A: モックHTTP境界で認証ヘッダ、claim/deliveryパス、配送内容の再送と一回実行を確認。ネットワーク実接続はしない。
- 報告（未検証）: 435 A ×4: invalidation=owner, registration, stale delivery, context-free CLI。各無効条件でSAFE_STOPPEDかつprovider未実行。
- 報告（未検証）: 449 A ×4: provider=CODEX, CLAUDE_CODE × decision=CONTINUE, CLARIFYING。同意取消後も中立cwdで旧rootを読まず会話継続。
- 報告（未検証）: 458 A ×2: provider=CODEX, CLAUDE_CODE。同意済みrootをcwdに選択しマーカーが読める。
- 報告（未検証）: 467 A ×4: provider=CODEX, CLAUDE_CODE × output=CONTINUEのrepository path参照, CONTRACT_DRAFT。取消後の中立実行を確認し、参照またはdraftを停止、決定を送らない。
- 報告（未検証）: 479 A: claim間で同意を取り消すと、次回旧rootを再利用しない。
- 報告（未検証）: 490 A: request identity不一致をclaimで拒否し、ローカルCLI直接開始がclaimを迂回できずproviderも起動しない。
- 報告（未検証）: 501 A ×2: invalidation=stop, session。context準備中の停止または世代変更で結果をfenceし、stopではprovider未実行。
- 報告（未検証）: 518 A: intake contextなしのlegacy応答と再起動後DUPLICATE、一回実行。互換性を考慮し廃止扱いしない。
- 報告（未検証）: 525 A: 同一idempotency keyで会話sequenceを変えた再実行を拒否。
- 報告（未検証）: 534 A: 1024 bytes上限を超える実subprocess出力を安全停止。
- 報告（未検証）: 541 A: Claudeのデフォルト起動引数をfixtureで照合し、読み取りツールのみ・MCP無効化を確認。
- 報告（未検証）: 559 U: approved-plan出力を実adapterが停止するケース。624のapproved proposal成功ケースと入力境界が異なる可能性があり、固定Protocolの現行契約をこの調査では確認できず、現行仕様か旧契約かは未確定。
- 報告（未検証）: 580 A: provider準備待ち中のregistration取消により成功配送を防ぐ。
- 報告（未検証）: 592 A: 動作中subprocessへのstop後にSAFE_STOPPED。プロセス終了そのものを独立したOS-level assertionで確認しているわけではない。
- 報告（未検証）: 602 A: 同時の同一claimで結果が一致しprovider実行が一回。
- 報告（未検証）: 612 A: 配送失敗後の再起動retryで完全な決定を再送しproviderを再実行しない。
- 報告（未検証）: 624 U: approved proposalの成功結果を手製supervisorで渡し同一受信のreplayを確認。559との差と固定Protocolの契約・永続journalとの関係を確認できず、現行契約の価値や代替性は未確定。ファイル名のjournal replayとは異なり明示的なfile journalや再起動は使わない。
- 報告（未検証）: 644 A: Map未解析、draft確認待ち、確定Map取得不可、理由不明の指示と内部ラベル非表示・自動再解析禁止を検査。固定文字列指示の検査であり実際のAI判断は検査しない。
- 報告（未検証）: 671 A ×16: provider=CODEX, CLAUDE_CODE × name=invalid contract field, missing contract field, invalid contract structure, conflicting scope, foreign evidence reference, foreign resolved question, malformed JSON, unknown secret field。SAFE_STOPPED/PAYLOAD_INVALIDと各許可済みvalidationFailure、payloadや秘密・拒否値・raw非送信を検査。
- 報告（未検証）: 686 A ×2: provider=CODEX, CLAUDE_CODE。通常回答と解決済み質問、特殊文字を含むliteral path、symbol impact、対象外repositoryを含む最小draftを保持。
- 報告（未検証）: 722 A: scopeの重複・禁止範囲、node種別、回答metadata、Map不要条件、literal path等のinstructionを文字列で検査。
- 報告（未検証）: 736 A: 単一ケース内でreference、unrelated、proxy、poisonedMessage、descriptorProxy、getter例外を反復し、安全停止、偽validationFailure拒否、getter未実行を検査。
- 報告（未検証）: 根拠: requirements/03-request-contract.md:70-86 は同一Supervisorを使う両入口、確認事項、再送安全性、提供されたEvidence IDのみの参照を要求する。追加の要件・他テストとの全件照合は未実施。現在のHEADは開始時コンテキスト上 ceec19c だが、Gitコマンドによる実HEAD検証は未実施。後続変更の証拠は観察していない。

## Follow-up

- 他のRunnerテストと固定Protocol契約を照合し、各Aの一意性、および559・624のUを確定する。特にB/Eの判定には同じ入力境界・観測結果・故障を検出する具体的な代替ケースが必要。
