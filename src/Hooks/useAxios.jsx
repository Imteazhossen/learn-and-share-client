import axios from "axios";

const axiosInstance = axios.create({
    baseURL: `https://learn-and-share-server.vercel.app/`
})


const useAxios = () => {
    return axiosInstance;
};

export default useAxios;