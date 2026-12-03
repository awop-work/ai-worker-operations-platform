# review-dashboard-state-domains-dec02 実行Summary

- Task: review-dashboard-state-domains-dec02
- Worker: slot-2
- Attempt: 4a361a61-0523-4a14-b155-62ba24379ef1
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-02T10:53:48.688Z

## 実行結果

26d9455 の7状態一覧と2つの文字数上限を、旧DB読取・マッピング・公開serializerからRust側の選択・表示まで静的に比較した。旧readerのWAITING条件はRust側でも一致する。追加条件によって旧表示が失われる可能性のある具体的な2件をfindingsに記載した。いずれも実DBでの同一条件比較は未実施。

## 変更Path

- なし

## 検証

- git show / git grep 26d9455、対象Rustソースの静的読取: 旧状態一覧の利用先を確認。Task表示状態7種は project-dashboard-read-model-mapping.ts:327–337 と browser_dashboard.rs:143–155、Human Gate状態5種は同mapping.ts:592–605 と browser_dashboard_details.rs:230–238 に対応する。
- 旧readerとRustのSQL・公開マッピングの比較: Artifact本文状態4種は旧readerの公開対象取得後に integration-mapping.ts:67–99 で絞り、Rustは browser_dashboard_details.rs:101–108 で同じ4種を選ぶ。Map Versionは旧がCURRENT/SUPERSEDEDを検証後CURRENTを表示し、Rustも dashboard_maps.rs:46–66 でCURRENTを選ぶ。初回解析BindingはACTIVE/CLAIMED/EXPIRED/REVOKED、DraftはDRAFT/SUBMITTEDで、旧 map-mapping.ts:116–157,422–514 と Rust map_repository_view.rs:147–174 に対応する。Rustにはbase_source_digest等の追加条件があり、各条件の実データ上の影響は未実測。
- 旧execution readerとRust execution SQLの比較: 旧 project-dashboard-read-model-reader.ts:599–607 と browser_dashboard_execution.rs:50–58 は、現行復元世代のSTARTING/RUNNING、およびタスク自体がWAITINGのときだけWAITING executionを選ぶ。旧mapping.ts:532–559はRunner Bindingを検証し、Rustは同ファイル:62–97でBindingとRunner Sessionの一致も要求する。旧公開serializer route-serialization.ts:154–174,350–374にはSession一致の追加検査はないが、同一DB条件での影響は未実測。
- 文字数と公開serializerの静的比較: 旧safeIdentifierはUTF-16長512以下、空白・制御文字・区切り文字を検査し、Rust request_contract.rs:74–84も同じ単位と上限を使う。旧safeTextと公開serializerのsafeStringはUTF-16長8192以下で、Rust browser_dashboard.rs:99–110も同じ単位と上限を使う。integration summaryにも旧512上限が使われる。既存の36 GET比較は再実行せず、境界値・追加条件についての実測も行っていない。

## Findings

- 報告（未検証）: [修正候補] crates/awop-control-plane/src/browser_dashboard.rs:99–110,159 はテキスト中のパス形式を追加で拒否する。例えば有効な他の行が揃ったタスクのタイトルが「Review /docs」の場合、旧 project-dashboard-read-model-mapping.ts:98–107,343 と公開 route-serialization.ts:283–315 は受理する一方、RustはTaskRow構築をUnavailableにする。旧表示を維持する必要があるか確認し、同一DB行によるGET比較で確定する。
- 報告（未検証）: [修正候補] crates/awop-control-plane/src/map_repository_view.rs:41–46 はRepository名とbaseBranchに4096 UTF-16単位上限と前後空白の禁止を追加する。旧 project-dashboard-read-model-map-mapping.ts:238–239,265–266,568–569 と公開 route-serialization-task-details.ts:19–41,63–74 は8192以下の非空文字列を受理するため、例えば他の条件が整った選択RepositoryのbaseBranchが4097文字の場合、旧Map表示がRustではUnavailableになる。保存経路でその値が成立するか、同一DB行でGET比較する必要がある。

## Follow-up

- なし
