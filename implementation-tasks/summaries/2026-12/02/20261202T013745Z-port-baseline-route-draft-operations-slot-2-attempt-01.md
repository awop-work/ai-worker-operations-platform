# port-baseline-route-draft-operations 実行Summary

- Task: port-baseline-route-draft-operations
- Worker: slot-2
- Attempt: d4d95ff8-a049-4183-b479-45d0d745d3aa
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T01:37:45.073Z

## 実行結果

指定した旧版26d9455とRust版81a55d6について、草案の5操作の公開入口と主要な状態遷移をソース照合した。既存の引継ぎ実測は通常操作などの一致を示す一方、全分岐と旧永続化の公開関数を網羅した同等性は未確認。今回、製品・テスト・DBは実行していない。

## 変更Path

- なし

## 検証

- git show / git grep による指定コミットの読み取り: 主要なHTTP、lifecycle、永続化、Rustルーターとmutationを照合。Gitは一時キャッシュ作成不可の警告を出したが、指定コミットのソースは読み取れた。
- 既存資料 docs/migrations/rust/2026-11-30-parity/baseline-draft-handover.md の確認: 過去の実測記録を参照。今回の再実行ではない。

## Findings

- 報告（未検証）: 共通の通常呼出経路: 旧版は src/app/api/projects/[projectId]/baseline-drafts/[draftId]/route.ts:5 からGET・PATCH・POSTを公開し、route-implementation.ts:493、route-shared.ts:360 を経て lifecycle と repository に接続する。Rustは crates/awop-control-plane/src/main.rs:267 から http.rs:151,175、browser_baseline_draft.rs:290 を経由する。Rustの登録はBrowserStateがある場合に限る。
- 報告（未検証）: 取得: 旧 lifecycle の read は baseline-draft-lifecycle.ts:278、永続化は baseline-draft-repository-store.ts:83。公開GETは item の route-implementation.ts:158,210 と collection の route-implementation.ts:53,89。Rustは browser_baseline_draft.rs:206,262,279 で同じProject内の草案を読み、PROJECT_VIEWを要求し、草案と履歴を返す。ソース上、旧内部readは草案またはnullを返す独立関数で、Rust HTTPでは履歴と一緒に読み出す。
- 報告（未検証）: 履歴: 旧 lifecycle は baseline-draft-lifecycle.ts:288、永続化は baseline-draft-repository-store.ts:102。公開GETは草案の後にhistoryを取得する。Rustは browser_baseline_draft.rs:232,246 で草案と履歴を同一のREPEATABLE READトランザクションから取得し、検証後に返す。独立した公開履歴HTTP操作は今回確認した入口にはない。旧内部history単体の全エラー条件とRustの複合GETの同等性は未確認。
- 報告（未検証）: 編集: 旧 PATCH route-implementation.ts:317,351 → baseline-draft-lifecycle.ts:225 → baseline-draft-repository-store.ts:74 → baseline-draft-repository-transaction.ts:133。Rustは browser_baseline_draft.rs:293 → baseline_draft_edit.rs:228,246。双方とも入力内容と期待版を受け、DRAFTを維持し版と履歴を進める構成。RustはCSRF、認可、保存された分析者、binding、構造不変、版を検査し、履歴と監査を同一トランザクションに保存する（baseline_draft_edit.rs:254,286,314,335,347,374,387）。
- 報告（未検証）: 提出: 旧 POST route-implementation.ts:377,413 → baseline-draft-lifecycle.ts:244 → baseline-draft-repository-store.ts:77。Rustは baseline_draft_edit.rs:237,246。期待版を受け、DRAFTからSUBMITTEDへ進め、版・履歴・監査を更新する（baseline_draft_edit.rs:32,340,347,374）。編集・提出はViewerを拒否し、保存された分析者を要求する。小文字actionの既知差は既存資料を参照。
- 報告（未検証）: 確定: 旧 POST route-implementation.ts:430 → baseline-draft-lifecycle.ts:261 → baseline-draft-repository-store.ts:80 → baseline-draft-repository-transaction.ts:133 と baseline-draft-map-transaction.ts:126。Rustは baseline_draft_edit.rs:237,358 → baseline_map_publish.rs。双方の構成は管理者によるSUBMITTEDからCONFIRMEDへの版更新とMap公開・履歴・監査を結ぶ。Map版上限での内部エラーと版競合の差、保存済み循環の既知差は baseline-draft-handover.md に記録されている。
- 報告（未検証）: 独立機能の調査: 旧 lifecycle の save と claim は5操作のほかに公開されるが、claim は save の直接委譲で独立した分岐ではない（baseline-draft-lifecycle.ts:204,222）。repository の create は別の作成操作（baseline-draft-repository-store.ts:70、baseline-draft-repository-transaction.ts:74）であり、5操作に含めて移植済みと判断できない。Runner経由の作成については今回の限定範囲では対応を確定していない。
- 報告（未検証）: 既存実測: baseline-draft-handover.md は、旧版保存草案をRustで編集・提出・確定し、版0→1→2→3、履歴4件、Map版1を確認したと記録する。古い版、理由、省略binding、監査失敗、同時確定なども比較済み。別リポジトリのMap引継ぎは13条件×2版の234要求であり、全入力・全障害分岐の証明ではない。

## Follow-up

- 旧永続化の公開補助関数と各失敗分岐を呼出元から網羅し、Rustの対応と未移植の独立機能を確定する。
- 旧save/createの通常Runner入口とRustの対応、認可失効・履歴単体エラー・競合時の詳細応答を別途照合する。
