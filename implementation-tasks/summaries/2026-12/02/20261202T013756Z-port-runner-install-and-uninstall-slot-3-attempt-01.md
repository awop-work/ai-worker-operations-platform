# port-runner-install-and-uninstall 実行Summary

- Task: port-runner-install-and-uninstall
- Worker: slot-3
- Attempt: 632979ef-54ff-4f28-a607-d836ea4e707f
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-02T01:37:56.064Z

## 実行結果

旧版84ab9b8とRust版f25d5bcの対象3ファイルを、固定Git版のソースと既存試験記録で比較した。通常の設定では共通する動作がある一方、既存plistの受理、起動失敗後、PATH解除、更新失敗後に差がある。配布全体の移行・障害処理は部分照合であり、完全な互換性は未確認。

## 変更Path

- なし

## 検証

- 既存記録 runner-install-start.md、runner-launch-handover.md、runner-cli-registration-cleanup.tsv を参照: 過去の隔離ホームでの比較を再利用。通常起動30条件、生成plist 12条件、保存済みplist読取41条件、追加の通常起動12条件、CLI解除18条件×各版2回が記録されている。サービス管理は境界で要求を数えており、実サービス起動や実利用者データでの削除の検証ではない。
- 固定Git版のソース照合: 対象の呼出元、処理順、成功・失敗時の状態を静的に照合した。今回、テスト、実機操作、外部接続は行っていない。
- native-test-registration.tsv、legacy-oracle-closure.tsv を参照: 旧インストールライフサイクル試験の固定版再実行、およびRustの導入・起動・削除に関する単体試験の成功が記録されている。個別試験の成功だけで未比較の全障害条件の一致は証明できない。

## Findings

- 報告（未検証）: 【導入・ソース照合】旧版は src/runtime/main.ts:1201,1377 から src/installation/installation-lifecycle.ts:554 を呼び、検証済み配布物を版ディレクトリに配置し、currentとCLIを登録する。通常CLI経路では常駐を開始し、App経路では登録後まで開始を遅らせる。Rustは crates/awop-runner/src/main.rs:313,370 から installation/install.rs:93,101,191 に入り、検証・版の配置・current選択を行う。App導入ではCLI登録、配布物CLI導入では起動後のCLI登録という呼出順の違いがある。両版とも起動結果が不確かな場合に無条件で導入物を削除しない経路を持つ。全失敗点の同等性は未確認。
- 報告（未検証）: 【更新・ソース照合】旧 installation-lifecycle.ts:429,498,618 は停止後に状態をスナップショットし、移行器を実行し、失敗時に旧版選択と状態の復元を試みる。Rust installation/update.rs:59,129,149 は互換状態を移行せず引き継ぎ、起動失敗時は停止と操作不存在が確認できた場合に限り旧版へ戻し、最新状態を保持する。これは復旧方針の差であり、この差だけから正当な状態の喪失は確定しない。根拠は candidate-decisions.tsv:31。
- 報告（未検証）: 【plist・既存実行結果】旧 src/installation/launch-agent-plist.ts:493,513 とRust installation/mod.rs:188,217 が生成・検査を担当する。既存比較の生成12条件では実行パス、引数、ラベル、ログイン時起動、再起動設定等が一致した。一方、XML宣言なしでDOCTYPEが先頭の有効な既存plist、XMLコメント、BOM、16,385バイトの設定などは旧版が起動要求まで進み、Rustは事前検査で拒否した。通常生成されるplistにはXML宣言がある。起動経路は旧 installation-lifecycle.ts:601、Rust installation/mod.rs:475。
- 報告（未検証）: 【起動失敗・既存実行結果】既存plistを使う通常起動でbootstrap失敗時、旧版は作成した設定を取り除いた。Rustは状態を再照会し、未登録を確認できれば元のplistを復元し、登録済みまたは照会不能なら起動要求に使った設定を残した。どちらも失敗を返した。根拠は runner-launch-handover.md と installation/mod.rs:509。
- 報告（未検証）: 【App削除・ソース照合】旧 src/runtime/main.ts:1548 → src/runtime/runner-app-uninstall.ts:35,85 → installation-lifecycle.ts:733、Rust crates/awop-runner/src/main.rs:537 → installation/uninstall.rs:212,356 が通常のApp削除経路。両版はOSアカウントのホームを基準に対象を確認し、常駐停止、登録解除の確認、対象Credentialの削除、CLI解除、版・current・Runner状態の削除を進め、成功時は未登録か登録解除済みかに応じた結果を返す。登録解除を確認できない場合は後続の所有データ削除に進まない。ユーザーWorktreeを削除対象に含めない。旧版のpending・receipt処理は runner-app-uninstall.ts:55,100、Rustは installation/revocation.rs:81 と uninstall.rs:236 にある。
- 報告（未検証）: 【削除途中・既存実行結果】通常のシェル設定では両版とも自分のCLIリンクとPATHブロックを解除し、無関係なコマンドや設定を保持した。既存の正規リンクとPATHブロックがあり .zshrc が0664または0660の場合、旧版は両方を解除したが、Rustはリンク削除後に権限検査で失敗してPATHブロックを残した。Rustの呼出順ではその後の版と状態の削除にも進まない。これは解除関数と呼出順の比較であり、実機アンインストールの実測ではない。根拠は runner-cli-registration-cleanup.tsv と installation/uninstall.rs:262。
- 報告（未検証）: 【利用者データ・既存実行結果】不正なUTF-8バイトを含むシェル設定の2条件では、旧版はPATHブロック解除時に当該バイトを置換文字に変えたが、Rustはブロック以外のバイトを保持した。重複PATHブロックは両版とも1回につき先頭の1個を除去した。根拠は runner-launch-handover.md と runner-cli-registration-cleanup.tsv。

## Follow-up

- 未比較のplist表記、および導入・更新・削除の各途中失敗における全状態遷移は、必要に応じて隔離環境で追加比較する。現時点では完全な移植一致を断定できない。
