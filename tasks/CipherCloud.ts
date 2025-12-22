import { task } from "hardhat/config";
import type { TaskArguments } from "hardhat/types";
import { Wallet } from "ethers";

task("task:address", "Prints the CipherCloud address").setAction(async function (_taskArguments: TaskArguments, hre) {
  const { deployments } = hre;

  const cipherCloud = await deployments.get("CipherCloud");

  console.log("CipherCloud address is " + cipherCloud.address);
});

task("task:message-count", "Returns how many messages a user has")
  .addParam("user", "User address to inspect")
  .addOptionalParam("address", "Optional CipherCloud contract address")
  .setAction(async function (taskArguments: TaskArguments, hre) {
    const { ethers, deployments } = hre;
    const deployment = taskArguments.address ? { address: taskArguments.address } : await deployments.get("CipherCloud");

    const contract = await ethers.getContractAt("CipherCloud", deployment.address);
    const total = await contract.getMessageCount(taskArguments.user);
    console.log(`Inbox for ${taskArguments.user}: ${total.toString()} messages`);
  });

task("task:send-message", "Sends an encrypted message with an FHE-protected key")
  .addParam("recipient", "Destination wallet")
  .addParam("ciphertext", "Off-chain encrypted message content")
  .addOptionalParam("ephemeral", "Ephemeral address used to encrypt the message")
  .addOptionalParam("address", "Optional CipherCloud contract address")
  .setAction(async function (taskArguments: TaskArguments, hre) {
    const { ethers, deployments, fhevm } = hre;

    await fhevm.initializeCLIApi();

    const deployment = taskArguments.address ? { address: taskArguments.address } : await deployments.get("CipherCloud");
    const contract = await ethers.getContractAt("CipherCloud", deployment.address);

    const [sender] = await ethers.getSigners();
    const ephemeralAddress = taskArguments.ephemeral || Wallet.createRandom().address;

    const encryptedKey = await fhevm
      .createEncryptedInput(deployment.address, sender.address)
      .addAddress(ephemeralAddress)
      .encrypt();

    const tx = await contract
      .connect(sender)
      .sendMessage(taskArguments.recipient, taskArguments.ciphertext, encryptedKey.handles[0], encryptedKey.inputProof);

    console.log(`Sent message with ephemeral address ${ephemeralAddress}. Tx: ${tx.hash}`);
    await tx.wait();
    console.log("Transaction confirmed");
  });

task("task:decrypt-key", "Decrypts the ephemeral address for a stored message")
  .addParam("user", "Inbox owner")
  .addParam("index", "Message index")
  .addOptionalParam("account", "Local signer index to use for decryption (default 0)")
  .addOptionalParam("address", "Optional CipherCloud contract address")
  .setAction(async function (taskArguments: TaskArguments, hre) {
    const { ethers, deployments, fhevm } = hre;

    await fhevm.initializeCLIApi();

    const deployment = taskArguments.address ? { address: taskArguments.address } : await deployments.get("CipherCloud");
    const contract = await ethers.getContractAt("CipherCloud", deployment.address);

    const accountIndex = taskArguments.account ? parseInt(taskArguments.account) : 0;
    const signers = await ethers.getSigners();
    if (accountIndex >= signers.length) {
      throw new Error(`Account index ${accountIndex} not available`);
    }

    const message = await contract.getMessage(taskArguments.user, taskArguments.index);
    const clearKey = await fhevm.userDecryptEaddress(
      message.encryptedEphemeralAddress,
      deployment.address,
      signers[accountIndex],
    );

    console.log(`Message ${taskArguments.index} for ${taskArguments.user}`);
    console.log(`Sender      : ${message.sender}`);
    console.log(`Ciphertext  : ${message.ciphertext}`);
    console.log(`Ephemeral A : ${clearKey}`);
  });
