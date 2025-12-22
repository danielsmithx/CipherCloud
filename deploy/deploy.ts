import { DeployFunction } from "hardhat-deploy/types";
import { HardhatRuntimeEnvironment } from "hardhat/types";

const func: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployer } = await hre.getNamedAccounts();
  const { deploy } = hre.deployments;

  const deployedCipherCloud = await deploy("CipherCloud", {
    from: deployer,
    log: true,
  });

  console.log(`CipherCloud contract: `, deployedCipherCloud.address);
};
export default func;
func.id = "deploy_cipherCloud"; // id required to prevent reexecution
func.tags = ["CipherCloud"];
