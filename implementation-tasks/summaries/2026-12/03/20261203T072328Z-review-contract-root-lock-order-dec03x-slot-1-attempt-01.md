# review-contract-root-lock-order-dec03x 実行Summary

- Task: review-contract-root-lock-order-dec03x
- Worker: slot-1
- Attempt: 4b9608f6-72c0-4335-b284-d9ad3ba93fac
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03T07:23:28.539Z

## 実行結果

固定版の保存処理は照合できたが、指定された読取範囲にはRust通常入口の呼出元と両版の承認保存処理が含まれないため、同時承認時のロック順序・再試行・外部応答を完結して判定できない。

## 変更Path

- なし

## 検証

- git rev-parse 26d9455 81a55d6: 両コミットを確認。コードと既存資料を読み取り専用で照合した。テストは実行していない。

## Findings

- 報告（未検証）: 確認事実 — 旧通常草稿入口: 26d9455 の src/control-server/request/request-intake-result-ingress.ts:105-123 は依頼行を FOR UPDATE して状態・依頼版を再確認し、同:383-390 で transaction-bound 版ストアを呼ぶ。store.ts:698-703 はその後プロジェクト行を FOR UPDATE し、root を解決して最新契約版を読んで次番号を決める。成功後は草稿を承認待ちに進める（request-intake-result-ingress.ts:443-451）。入口の戻り値は STALE、INVALID時の保存点巻戻し後の APPLIED、または正常時 APPLIED であり、HTTP応答は指定範囲から確定できない（同:464-478）。
- 報告（未検証）: 確認事実 — Rust草稿保存部: 81a55d6 の crates/awop-control-plane/src/runner_conversation_contract_draft.rs:64-71 は対象repositoryを FOR SHARE、同:98-110 は草稿保存後に版追加、同:268-308 は既存rootを FOR UPDATE してから max(version_number)+1 を保存する。同:111-135 は依頼を期待版で更新し監査を追加する。関数は成功時 Ok(None)、不正な草稿等では通知、DBエラーは伝播するが、呼出元側の先行ロック・再試行・外部応答は読取範囲外である。
- 報告（未検証）: 確認事実 — 同じ既存rootへの追加: 旧版ストアはプロジェクト単位のロック後に最新番号を読むため、独立した同時appendは順に次番号を得る。tests/integration/awop-03-05-d0-contract-version-store.test.ts:423-447 は初版後の2同時appendで版2・3を期待するが、これは汎用ストアの試験であり通常入口の同時応答の証明ではない。Rust草稿保存部は既存root行で直列化し、そのロック後に最大番号を読む。双方の外側の競合処理や失敗時応答は、この範囲だけでは比較できない。
- 報告（未検証）: 確認事実 — root不存在: 旧版ストアはプロジェクトロックの下で依頼と所有者を確認してrootを作り、既存版がなければ版1を作る（store.ts:644-670,672-684）。Rust草稿保存部は不存在を返した SELECT FOR UPDATE では行をロックできず、INSERTでrootを作った後に最大番号0から版1を作る（runner_conversation_contract_draft.rs:268-292）。Rust通常入口が別の行で事前に直列化するか、衝突をどう処理するかは未確認であり、root不存在時に二重作成が起こると断定できない。
- 報告（未検証）: 確認事実 — 旧再承認通常サービスはプロジェクトを先にロックし、rootと最新承認版を確かめる。版ID指定なら既存版を確認し、省略なら最新未承認版が同内容のとき再利用し、それ以外は追加する（26d9455 の request/reapproval.ts:220-300、request/reapproval-persistence.ts:330-394,458-482）。rootが見つからなければ not-found（reapproval.ts:240-254）。同じ案の再送と異なる案の逐次提出についての実測は spec の docs/migrations/rust/2026-11-30-parity/contract-reapproval-audit.md:20-26 にあるが、同時実行の証明ではない。
- 報告（未検証）: 確認事実 — 旧単独APIの条件: task-contract-version/store.ts:786-796 の appendReapproval はroot IDの指定を必須にするが、実際のappendは同じresolveRootを使い、不存在時には依頼の照合後に指定IDで作成を試みる。これを、root不存在なら拒否する上記の再承認サービスと混同できない。別の task-contract-repository.ts:42-50,274-315 の create は呼出元指定の版番号を使い、毎回rootのINSERTを試みる別APIであり、通常の自動採番appendの挙動ではない。
- 報告（未検証）: 確認事実 — 既存資料 project-request-lifecycle.md:21-25 は承認APIの同一キー再送、古い版への409等の逐次比較を記録するが、同じ依頼の同時承認のロック順序や同時応答までは示していない。

## Follow-up

- 完全な照合には、81a55d6 のRust草稿保存・再承認・承認の呼出元、書込補助とエラー／HTTP変換、および26d9455の承認ストア・入口を読取範囲に追加する必要がある。必要に応じて、同時受付の実DB検証結果も指定してほしい。
