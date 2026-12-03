# AWOP-03-16 実装・受入結果

状態: DONE。正本は[正式Ticket](../../../../03-request-contract/tickets/AWOP-03-16-impact-review-delivery.md)。Commit・Pushなし。

保存された仕様を確認できる時だけ影響確認ボタンを表示する。通信が30秒応答しない場合、または状態確認を2分続けても完了しない場合は、処理失敗と断定せず同じ操作の手動再確認へ戻す。通信拒否・不正応答でも操作IDを保持し、自動で新しい分析を開始しない。画面離脱・古い応答では現在の表示を変更しない。

直近の影響分析はRunner Journalで成功済みだが、閉じたSessionのCommandがServerに残り、結果が未保存だった。通常会話の再接続回収から影響分析が漏れていたため、既存の同一Runner・世代・最新Command・Request・権限の条件で回収する。保存時にも現在のContext・Mapを確認する。Runnerの既存Journal配送を利用し、Runner Source・配布版は変更しない。

## Evidence

- Web: 影響確認UI・API14/14、仕様確認との表示タイミングを含む会話UI19/19。追加の待機・通信拒否テストと表示条件テストは修正前の失敗を確認した。
- Web型検査、変更Lint、差分確認は成功。
- Control Plane: 単体6/6、隔離実DB24/24、型検査・変更Lint・差分確認成功。再接続回収漏れとclaim後の最新Command検査漏れを修正前のテストで再現した。
- 読み取り専用レビューで通信拒否時の操作ID消失を修正し、適用Transactionの最新Command検査も追加した。最終レビューに追加blockerなし。
- 既存のProject LockとMigrationの外部キーがCommand挿入を直列化することを実DBで確認し、追加のLockは不要と判断した。
- 稼働Source／Test8ファイルを変更前保存とhash照合付きで反映。Serverを既存プロセスの設定再読込で更新し、Web HTTP200、Server health HTTP200、影響確認経路HTTP405を確認。認証なしGETだけで、新しい分析は行っていない。
- `acceptance-artifacts/AWOP-03-16/`に反映Manifest・変更前ファイル・型検査した反映Helperを保持。
- 反映後の読み取り確認で、停止していた影響分析のCommandが現在のSessionへ回収され、Runner保存済み成功結果がServerでSUCCEEDED／APPLIEDになったことを確認した。手動のDB変更や新しい分析要求は行っていない。

## 検証の限界

新しい実AI分析や利用者Requestの承認・Task作成は行わない。Session自体が切り替わった原因は今回の読み取り調査では確定していない。今回の修正はその後の結果配送とUI待機からの復帰を対象とする。
