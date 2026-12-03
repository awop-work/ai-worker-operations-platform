# migration-source-verdict-014 実行Summary

- Task: migration-source-verdict-014
- Worker: slot-1
- Attempt: 05625578-d181-4392-b0c4-6ca578c171e3
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:49:14.889Z

## 実行結果

固定版 26d9455 と 81a55d6 のソースを比較した。15ファイルを個別に記載したが、削除・設定変更・Runner 認証の一部について DB mutation と失敗時の副作用まで照合しきれていないため、全体判定は partial。ファイル変更、テスト実行、外部接続は行っていない。

## 変更Path

- なし

## 検証

- git show / git grep を使用した固定 SHA のソース比較: 実施。Git は一時キャッシュを作れない警告を出したが、対象ソースの読み取りはできた。実行時検証は契約の対象外。

## Findings

- 報告（未検証）: 1 | 一部欠落 | 旧:src/app/api/health/route.ts:5 | 配布:crates/awop-control-plane/src/http.rs:63、crates/awop-control-plane/src/main.rs:61 | 正常時の health report と origin エラー応答を実装。通常起動では origin 設定エラー時に main がルーター作成前に終了するため、旧ルートの HTTP 500 を返す分岐は到達できない。
- 報告（未検証）: 2 | 保留 | 旧:src/app/api/projects/[projectId]/route-implementation.ts:442 | 配布:crates/awop-control-plane/src/browser_deletion.rs:65、同:125、crates/awop-control-plane/src/http.rs:170 | Admin の削除確認 GET、CSRF・認証付き DELETE、結果コードの対応とルート接続は確認。削除途中の失敗時に残る監査・artifact・DB 状態の同等性は未確定で、旧 deletion 実装と Rust project_deletion の各失敗分岐の照合が必要。
- 報告（未検証）: 3 | 保留 | 旧:src/app/api/projects/[projectId]/route.ts:3 | 配布:crates/awop-control-plane/src/browser_deletion.rs:103、crates/awop-control-plane/src/http.rs:170、crates/awop-control-plane/src/main.rs:267 | GET と DELETE のルーター接続は確認。各操作の完全性は番号2の削除失敗時の副作用の照合に依存する。
- 報告（未検証）: 4 | 一部欠落 | 旧:src/app/api/projects/[projectId]/settings/personal-runner-route-serialization.ts:54 | 配布:crates/awop-control-plane/src/browser_runner_settings.rs:151 | Runner の所有者限定一覧、接続状態、CLI availability、配布情報を生成する。一方、旧シリアライザーが受け付ける RUNNER_READ_UNAVAILABLE の部分結果は、配布側では DB 読み取り失敗が全体の 503 となる。旧 production read model がこの分岐を生成する条件は未確認。
- 報告（未検証）: 5 | 保留 | 旧:src/app/api/projects/[projectId]/settings/route-implementation.ts:282 | 配布:crates/awop-control-plane/src/browser_runner_settings.rs:64、crates/awop-control-plane/src/browser_project_settings.rs:63、同:143、crates/awop-control-plane/src/browser_repository_register.rs:31、crates/awop-control-plane/src/browser_repository_disable.rs:46 | 設定 GET、automation PATCH、repository POST・DELETE と personal GET の接続を確認。PATCH は version 条件更新と audit を同一 transaction で行い、登録競合と無効化の拒否でも audit を記録する。旧側の対応する各失敗時 audit と状態変更の完全な照合には旧 repository 実装の確認が必要。
- 報告（未検証）: 6 | 保留 | 旧:src/app/api/projects/[projectId]/settings/route-input.ts:80 | 配布:crates/awop-control-plane/src/browser_project_settings.rs:48、同:170 | 固定 query、project ID、automation のキー・boolean・version の検証に対応するコードを確認。旧 session 検証および入力境界の全異常値と各 handler の差は未確定で、共通認証・各 mutation 入力の照合が必要。
- 報告（未検証）: 7 | 一部欠落 | 旧:src/app/api/projects/[projectId]/settings/route-serialization.ts:230 | 配布:crates/awop-control-plane/src/browser_project_settings.rs:94、同:101、同:115 | automation・repository・runner・distribution の表示を生成する。旧コードは repository または runner の unavailable resource を個別に返せるが、配布側の SQL 読み取り失敗は全体の 503 となる。旧内部 read model の legacy providers フィールド許容は、DB から直接生成する構成では該当しないため、これだけで永続データ欠落とは判定していない。
- 報告（未検証）: 8 | 保留 | 旧:src/app/api/projects/[projectId]/settings/route.ts:3 | 配布:crates/awop-control-plane/src/browser_runner_settings.rs:64、crates/awop-control-plane/src/http.rs:179、crates/awop-control-plane/src/main.rs:267 | GET・PATCH・POST・DELETE の通常ルーターへの接続を確認。各操作の完全性は番号5の未確認事項に依存する。
- 報告（未検証）: 9 | 一部欠落 | 旧:src/app/api/projects/[projectId]/settings/runners/route.ts:3 | 配布:crates/awop-control-plane/src/browser_runner_settings.rs:64、同:151、crates/awop-control-plane/src/http.rs:179 | personal Runner GET は通常ルーターに接続され所有者で絞る。旧シリアライザーにある Runner 読み取り unavailable の部分結果については番号4の差がある。
- 報告（未検証）: 10 | 保留 | 旧:src/app/api/projects/creation-route-implementation.ts:162 | 配布:crates/awop-control-plane/src/browser_project_create.rs:53、同:98、crates/awop-control-plane/src/http.rs:180 | CSRF、認証、4096 byte 制限、名前検証、作成結果とエラーを確認。Rust 側は project・role・membership・map・設定・audit を transaction で作成する。旧 createProject の transaction と失敗時の副作用を未照合のため全機能の同等性は保留。
- 報告（未検証）: 11 | 対応確認 | 旧:src/app/api/projects/creation-route-input.ts:9 | 配布:crates/awop-control-plane/src/browser_project_create.rs:53、crates/awop-control-plane/src/http.rs:180 | 旧ファイルは認証・作成・origin の依存型と実行時 callable 検証を定義する。Rust 側は型付き BrowserState と create handler の構成でこれらの依存を受け、通常ルーターから呼ばれる。
- 報告（未検証）: 12 | 保留 | 旧:src/app/api/projects/route-implementation.ts:51 | 配布:crates/awop-control-plane/src/browser.rs:448、同:637、crates/awop-control-plane/src/http.rs:164 | 認証済み project 一覧、データ検証、CSRF cookie 発行、503 の対応を確認。旧一覧 read model の全フィルターと失効競合を DB query まで完全には照合していない。
- 報告（未検証）: 13 | 保留 | 旧:src/app/api/projects/route.ts:3 | 配布:crates/awop-control-plane/src/browser.rs:637、crates/awop-control-plane/src/browser_project_create.rs:49、crates/awop-control-plane/src/http.rs:164 | GET 一覧と POST 作成は通常ルーターに接続される。実装全体の完全性は番号10・12の未確認事項に依存する。
- 報告（未検証）: 14 | 保留 | 旧:src/app/api/runner/v1/availability/route-implementation.ts:4 | 配布:crates/awop-control-plane/src/runner_availability_device.rs:33、同:116、同:159、同:244、crates/awop-control-plane/src/runner_session.rs:216 | Bearer 認証、入力検証、setup 完了・reconcile、scope・session・cleanup gate、拒否時の transaction rollback に対応するコードを確認。旧 credential 検証の全失敗時副作用と Rust の資格情報照合を比較しきれておらず、同等性は保留。
- 報告（未検証）: 15 | 保留 | 旧:src/app/api/runner/v1/availability/route.ts:4 | 配布:crates/awop-control-plane/src/runner_session.rs:24、同:184、同:216、crates/awop-control-plane/src/http.rs:186、crates/awop-control-plane/src/main.rs:267 | Runner availability POST は Runner state が構成された通常ルーターに接続される。操作の完全性は番号14の認証失敗時の未確認事項に依存する。

## Follow-up

- 番号2・3は旧 project deletion と配布 project_deletion の DB・artifact・監査の失敗分岐を照合する。
- 番号5・8・10・12・13・14・15は、各旧 production 依存先と配布側の DB mutation、失効・競合・失敗時副作用を追加で照合する。
