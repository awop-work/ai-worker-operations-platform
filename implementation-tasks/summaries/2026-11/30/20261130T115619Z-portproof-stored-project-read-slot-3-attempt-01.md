# portproof-stored-project-read 実行Summary

- Task: portproof-stored-project-read
- Worker: slot-3
- Attempt: 0a00add0-4745-4833-acff-71dd718d5de7
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-30T11:56:19.945Z

## 実行結果

指定された両コミットの登録・表示・Impact GET を静的に照合した。通常の GitHub 登録で保存される正規 ID は host を含まない owner/repo 形式。旧コードの汎用永続化経路は非 GitHub host 付き ID も扱えるが、旧設定 POST の GitHub 検証はその登録を通さない。承認済み依頼の Impact GET は旧実装では 404、Rust の SELECT は承認状態を条件にしない。

## 変更Path

- なし

## 検証

- git show 26d9455 / 81a55d6 の対象ファイルと指定 read scope の静的照合: 完了。テスト実行、DB 接続、外部接続、ファイル変更は行っていない。

## Findings

- 報告（未検証）: 観察: 26d9455 の正規化は GitHub の URL、SCP 形式、github.com/owner/repo を小文字の owner/repo に変換する。一方、汎用正規化は非 GitHub host を host/owner/repo として保持できる。旧 project 作成・Repository ownership の永続化はこの正規化結果を保存するため、host 付き値を扱う内部経路は存在する。根拠: src/control-server/persistence/repository-ownership/repository-ownership-input.ts:166、:192、:226、src/control-server/persistence/project-repository.ts:333、:864、src/control-server/persistence/repository-ownership/repository-ownership-repository.ts:402、:993。
- 報告（未検証）: 観察: ただし旧設定 POST は repositoryUrl を GitHub branch 検証に渡し、正規化結果がちょうど owner/repo の 2 要素であることと、明示 host が GitHub であることを要求する。その後に同じ入力を登録する。したがって、この POST の通常の成功経路から非 GitHub host/owner/repo が保存されるとは結論できない。根拠: src/control-server/persistence/repository-ownership/github-branch-verification.ts:44、src/app/api/projects/[projectId]/settings/route-implementation.ts:413。
- 報告（未検証）: 観察: 81a55d6 の Rust 登録は GitHub の host 付き入力を受け、host を除去し小文字化して owner/repo を保存する。テスト例も Github.com/Org/Repo → org/repo を示す。根拠: crates/awop-control-plane/src/github_repository_probe.rs:140、:193、:301、crates/awop-control-plane/src/browser_repository_register.rs:61、:164。
- 報告（未検証）: 観察: 旧設定 GET は保存値を displayName に使い、汎用正規 ID として検証する。レスポンスの displayName 検証は複数のスラッシュを許し、host/owner/repo も通り得る。Rust GET は全 Repository 行を読み、displayName が小文字かつスラッシュ区切りで厳密に 2 要素であることなどを要求するため、保存済み host/owner/repo が 1 行でもあれば GET 全体が 503 SETTINGS_UNAVAILABLE になる。これは内部経路や既存データにその値がある場合の差であり、通常の旧設定 POST がその値を生成する証拠ではない。根拠: src/control-server/persistence/project-settings-read-repository.ts:397、src/app/api/projects/[projectId]/settings/route-serialization.ts:124、:395、crates/awop-control-plane/src/browser_project_settings.rs:29、:101、crates/awop-control-plane/src/browser_runner_settings.rs:32。
- 報告（未検証）: 観察: 旧 Impact GET は requestApi.read を呼び、null または所有者・ID 不一致なら 404。read は本人の依頼でも WITHDRAWN または承認前状態に限って返すため、APPROVED は null となる。根拠: src/app/api/projects/[projectId]/requests/[requestId]/impact-analysis/route-implementation.ts:20、src/control-server/request/request-api.ts:444、:576。
- 報告（未検証）: 観察: Rust Impact GET は認証と RequestCreate 認可の後、requests を project_id・request_id・requester_user_id だけで SELECT し、status を絞らない。したがって本人の APPROVED 行もこの入口を通る。その後は最新 Contract Version の不一致で STALE、保存 Impact 不在で NOT_SAVED、snapshot 検証不一致などで STALE を返し得る。根拠: crates/awop-control-plane/src/request_impact_read.rs:134、:157、:175、:190。
- 報告（未検証）: 提案: 互換性の判断では、旧設定 POST の入力許容と内部永続化が扱える値を分けて評価し、host 付き保存行の移行対象性を確認する。Impact GET の差は APPROVED の実データを含む比較で意図を判定する。

## Follow-up

- 未解決: 実際の保存データに host/owner/repo が存在するか、また APPROVED 時の Impact GET の正しい契約がどちらかは、静的な指定範囲だけでは確定できない。
