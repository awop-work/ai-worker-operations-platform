# R2-W01-delivery-check 実行Summary

- Task: R2-W01-delivery-check
- Worker: slot-2
- Attempt: 1eafc57a-51a1-4f3a-9efd-2263dc710696
- Outcome: completed
- Execution Repository: ops
- Updated At: 2026-12-14T12:41:51.894Z

## 実行結果

Staging・本番のWeb／Control Planeについて、未コミット差分、未追跡の共通検証スクリプト、Workflow、事前検査、導入・復旧処理、Rust運用ツールと関連試験を静的に確認した。通常経路では環境、版、full SHA、CI実行ID、attemptと配布物の照合が追加されている。一方、実行主体の分離、systemdの実効定義、失敗時の記録と復旧に停止条件の不足がある。指定範囲外のRustビルドAction内部、実環境の権限・ランナー設定は未確認。契約に従い実行試験、外部接続、ファイル変更は行っていない。Stagingの認証復帰は後続のC3として除外した。

## 変更Path

- なし

## 検証

- git --no-optional-locks status --short --untracked-files=all -- <指定範囲>: 変更済み11ファイルと未追跡のdeployment/staging/verify-installation.shを確認。
- git --no-optional-locks diff HEAD -- <指定された変更ファイル>: Workflow、配布スクリプト、運用文書、Rust試験の差分を確認。Gitの一時キャッシュ作成に関する警告が出たが差分は取得できた。
- nl -ba -w1 / rg -n --heading / diff -u による指定ファイルの静的照合: SEC-01、AC-36、配布権限表、照合手順と両環境の呼び出し経路を確認。実行試験は契約上禁止。

## Findings

- 報告（未検証）: [高] 配布ユーザーとサービスユーザーの分離確認が不十分。deployment/staging/remote-deploy.sh:689-696、deployment/production/remote-deploy.sh:687-694では対象サービスのUIDだけを比較する。例えばWeb配布ユーザーがControl Planeの実行UIDと同じでも通過し、そのサービスから転送領域を書き換えられる。またid -uが失敗して空文字を返した場合も比較が偽となり処理が続く。両サービスのUID取得成功を確認し、配布主体との重複を転送前に拒否する必要がある。根拠はdetailed-design/infrastructure/README.md:42-51、AWOP-17-22-C2.md:35-36。
- 報告（未検証）: [高] 配布先の環境確認より先に事前検査が別環境へ記録を書き込める。.github/workflows/deploy-staging.yml:256、deploy-production.yml:253から呼ばれる両環境のremote-preflight.sh:168,241-242,270-272は環境マーカーを確認せず試行記録を作成する。新しいcheck_hostの初回実行はdeployment/staging/deploy.sh:147、deployment/production/deploy.sh:148のprepare_incomingまで遅れる。接続先を取り違えてSSH認証が成立すると、誤った環境への書き込みを後段の拒否では防げない。事前検査の書き込み前にも対象環境と記録先の保護を確認する必要がある。根拠はrequirements/13-decisions.md:194、detailed-design/infrastructure/README.md:44-49。
- 報告（未検証）: [高] systemdが読み込む追加定義を見逃す。deployment/staging/verify-installation.sh:122-134,231-234は3か所の完全なunit名に対応する.dだけを拒否し、配置した単体ファイルを照合する。例えばawop-.service.dやservice.dに対象サービスへ適用される設定がある場合、検証したunitと実効設定が異なっても両環境のremote-deploy.sh:881-899付近で再読み込みと起動へ進む。適用される追加定義を網羅して検証対象外の変更を拒否する必要がある。根拠はrequirements/10-deployment-and-quality.md:169、operations/deployment/release-operations.md:59-63。
- 報告（未検証）: [中] Stagingで既存のLoadCredential設定を専用drop-inに置く構成が配布不能になる。deployment/staging/README.md:114とsystemd/awop-control-plane.service:18-20はホスト側のLoadCredential利用を想定しているが、verify-installation.sh:131-133はroot所有で保護されたawop-control-plane.service.dも無条件に拒否する。該当構成ではremote-deploy.sh:205で正常な更新が停止する。必要な定義を検証対象へ取り込むか、同等の資格情報供給を維持する移行手順を確定する必要がある。根拠はAWOP-17-22-C2.md:35-40と既存のStaging運用手順。
- 報告（未検証）: [高] 切り戻し時に旧版の実ファイルとサービス定義を検証しない。両環境のremote-deploy.sh:504-595では旧版の成功JSONと識別子を確認するが、旧版の保存済み一覧との再照合を行わない。tools/awop-ops/src/recovery.rs:130-180も記録の整合性だけを検査する。旧版のファイルが変更された状態で新版の起動やHealth確認が失敗すると、Control Planeでは旧版のawop-dbを実行し、両対象とも新版のunitを残したまま旧版へリンクを戻して再起動できる。旧版の実物、権限、対応するunitの一致を確認できない場合は復旧を停止する必要がある。根拠はrequirements/11-release-plan.md:64-71、operations/deployment/release-operations.md:61-63。
- 報告（未検証）: [中] 最終照合失敗時に成功済みの試行記録が残る。deployment/staging/remote-deploy.sh:951-953、deployment/production/remote-deploy.sh:949-951は成功状態を記録してから、両ファイルのfinish_record:637-645で転送物を再検査する。この間に転送物や検証記録が欠落すると、終了コードは失敗になるが試行JSONはsucceededのまま残る。途中の照合失敗でも同じ早期終了によりin_progressが残り得る。信頼できる処理で最終確認後に成功を確定し、転送物が信用できない場合にも停止箇所と理由を保持する必要がある。根拠はoperations/deployment/release-operations.md:55-63、deployment/staging/README.md:93-95。

## Follow-up

- なし
