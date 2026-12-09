# AWOP-05-04-C0 旧LaunchAgent Unit試験の撤去

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `runner`
- Updated At: 2026-12-09T00:48:15Z

## 実行結果

Runner候補tree `a040cb4e035883b6a29194eae27f327e18863d27` で、旧LaunchAgent Unit試験を削除した。Rustの登録・停止・更新・アンインストールで、選択済みVersionの起動、再起動時のPID確認、初回起動失敗時のplist削除、停止が確定しない場合の保全を検証している。残っていたLibrary・LaunchAgentsへのリンクと不正plistの条件を既存のRust試験に追加した。

## 変更Path

- `crates/awop-runner/src/installation/mod.rs`
- `tests/unit/awop-05-04-launchagent.test.ts`

## 検証

- 変更したRust試験2件が成功。リンク先や不正plistを書き換えず、サービス制御を呼ばないことを確認した。失敗処理やローカルファイル保持には既存のRust試験の結果も使用した。[アンインストール試験](../AWOP-05-10-R43/20261209T004416Z-slot-1-attempt-01.md)
- Rust整形、TypeScriptコンパイル対象の読取、`git diff --cached --check 5375901` が成功した。統合候補パッチのSHA-256は `975886cd4feed1962453bb36ac95b5e2c5250af1f87d5be2296f39982a3a1290`。

## Findings

- 同じ候補には、Rust試験14件を確認して受け入れた旧 `runner-app-uninstall.test.ts` の撤去も含む。実機の導入・更新・解除の統合試験は残る。

## Follow-up

- 署名済み配布物を使う旧統合試験に必要な条件を現行のRelease・Rust試験で確認し、共用の旧インストール処理を撤去する。
