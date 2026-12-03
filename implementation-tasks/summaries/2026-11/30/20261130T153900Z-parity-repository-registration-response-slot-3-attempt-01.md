# parity-repository-registration-response 実行Summary

- Task: parity-repository-registration-response
- Worker: slot-3
- Attempt: 96a87c41-e05b-48e5-a706-654b94264986
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:39:00.869Z

## 実行結果

指定版のコード上、旧 TypeScript 版は owner/repo..name をリモート照会前に拒否せず、正常な模擬照会と登録が成功すれば保存して 201 を返す。一方、配布 Rust 版は照会前に 400 で拒否する。旧版で保存された同名の行は、両版とも設定読取時に拒否する。

## 変更Path

- なし

## 検証

- 指定された src、crates、tests、および CI 関連範囲のコード検索と該当箇所の読取: 実施。外部接続、テスト実行、ファイル変更は行っていない。

## Findings

- 報告（未検証）: 旧版の登録入口は repositoryUrl の型、長さ、前後空白を検査する。正規化はパス要素が単独の「.」または「..」の場合を拒否するが、要素内の連続ドットは拒否しない。したがって owner/repo..name はこの段階を通過する。根拠: src/app/api/projects/[projectId]/settings/route-implementation.ts:335、src/control-server/persistence/repository-ownership/repository-ownership-input.ts:131。
- 報告（未検証）: 旧版の GitHub 照会処理は正規化後に owner と repository の二要素、および指定ホストを検査するが、repository 内の連続ドットを禁止しない。その後、/repos/owner/repo..name に照会する。これは実装内の形式検査についての結論であり、実際の GitHub がその名前を受理するという確認ではない。根拠: src/control-server/persistence/repository-ownership/github-branch-verification.ts:44。
- 報告（未検証）: 旧版では、模擬応答が一致する full_name、許容される private、default_branch、対応する branch 名と40桁の16進 SHA を返し、認可・競合・DB 処理も成功する場合、normalizedIdentifier に owner/repo..name、baseBranch と currentCommitSha を保存し、監査を記録する。登録応答は 201 で repository の displayName に同じ識別子を含む。根拠: src/control-server/persistence/repository-ownership/github-branch-verification.ts:92、src/control-server/persistence/repository-ownership/repository-ownership-repository.ts:963、src/auth/server-bootstrap.ts:1353、src/app/api/projects/[projectId]/settings/route-implementation.ts:413。
- 報告（未検証）: 配布 Rust 版では canonical_identity 自体は要素内の連続ドットを許すが、登録ハンドラが直後に repository_name を適用し、連続ドットを含む識別子を照会前に拒否する。応答は 400 SETTINGS_REQUEST_INVALID。根拠: crates/awop-control-plane/src/github_repository_probe.rs:140、crates/awop-control-plane/src/browser_repository_register.rs:61、crates/awop-control-plane/src/browser_project_settings.rs:29、crates/awop-control-plane/src/browser_runner_settings.rs:46。
- 報告（未検証）: 設定読取では、旧版のシリアライザが displayName の連続ドットを拒否し、GET は 503 SETTINGS_UNAVAILABLE を返す。配布版も DB 行の normalized_identifier に repository_name を適用し、同じ行を拒否して 503 SETTINGS_UNAVAILABLE を返す。根拠: src/app/api/projects/[projectId]/settings/route-serialization.ts:124、src/app/api/projects/[projectId]/settings/route-implementation.ts:315、crates/awop-control-plane/src/browser_project_settings.rs:101、crates/awop-control-plane/src/browser_runner_settings.rs:46。

## Follow-up

- なし
