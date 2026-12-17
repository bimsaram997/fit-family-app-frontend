import { useState, FormEvent, ChangeEvent } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
    TextField, Button, Alert, Typography, Paper, Box,
    MenuItem, Select, InputLabel, FormControl, SelectChangeEvent
} from '@mui/material';
import axios from 'axios';
import apiClient from '../api/client';
import { ActivityLevel, ApiError } from '../types';
import { registerSchema, RegisterFormData } from '../validators/authSchemas';
import { useForm, Controller, Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

export default function Register() {
    const navigate = useNavigate();
    const [error, setError] = useState<string>('');
    const [loading, setLoading] = useState<boolean>(false);

    // Initialize React Hook Form
    const { control, handleSubmit, formState: { errors } } = useForm<RegisterFormData>({
        resolver: zodResolver(registerSchema) as Resolver<RegisterFormData, any, RegisterFormData>,
        defaultValues: {
            name: '',
            email: '',
            password: '',
            age: undefined, // Changed from ''
            gender: 'male',
            weight_kg: undefined, // Changed from ''
            height_cm: undefined, // Changed from ''
            goal_weight_kg: undefined, // Changed from ''
            activityLevel: 'moderate',
            targetDate: '', // Added default value for targetDate
        }
    });

    const onSubmit = async (data: RegisterFormData) => {
        setError('');
        setLoading(true);

        try {
            await apiClient.post('/register', data);
            navigate('/login');
        } catch (err) {
            if (axios.isAxiosError<ApiError>(err)) {
                if (err.response?.data?.errors) {
                    setError(err.response.data.errors.join(', '));
                } else {
                    setError(err.response?.data?.error || 'Registration failed');
                }
            } else {
                setError('An unexpected error occurred');
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <Box className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
            <Paper elevation={3} className="p-8 w-full max-w-md">
                <Typography variant="h4" component="h1" align="center" gutterBottom>
                    Fit Family Registration
                </Typography>
                {error && <Alert severity="error" className="mb-4">{error}</Alert>}

                <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Name Field */}
                        <Controller name="name" control={control} render={({ field }) => (
                            <TextField {...field} label="Name" fullWidth required error={!!errors.name} helperText={errors.name?.message} />
                        )} />
                        {/* Email Field */}
                        <Controller name="email" control={control} render={({ field }) => (
                            <TextField {...field} label="Email" type="email" fullWidth required error={!!errors.email} helperText={errors.email?.message} />
                        )} />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Password Field */}
                        <Controller name="password" control={control} render={({ field }) => (
                            <TextField {...field} label="Password" type="password" fullWidth required error={!!errors.password} helperText={errors.password?.message} />
                        )} />
                        {/* Age Field */}
                        <Controller name="age" control={control} render={({ field }) => (
                            <TextField {...field} label="Age" type="number" fullWidth required error={!!errors.age} helperText={errors.age?.message} />
                        )} />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Gender Field */}
                        <Controller name="gender" control={control} render={({ field }) => (
                            <FormControl fullWidth required error={!!errors.gender}>
                                <InputLabel>Gender</InputLabel>
                                <Select {...field} label="Gender">
                                    <MenuItem value="male">Male</MenuItem>
                                    <MenuItem value="female">Female</MenuItem>
                                    <MenuItem value="other">Other</MenuItem>
                                </Select>
                            </FormControl>
                        )} />
                        {/* Activity Level Field */}
                        <Controller name="activityLevel" control={control} render={({ field }) => (
                            <FormControl fullWidth required error={!!errors.activityLevel}>
                                <InputLabel>Activity Level</InputLabel>
                                <Select {...field} label="Activity Level">
                                    <MenuItem value="sedentary">Sedentary</MenuItem>
                                    <MenuItem value="light">Light</MenuItem>
                                    <MenuItem value="moderate">Moderate</MenuItem>
                                    <MenuItem value="active">Active</MenuItem>
                                    <MenuItem value="very_active">Very Active</MenuItem>
                                </Select>
                            </FormControl>
                        )} />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Weight Field */}
                        <Controller name="weight_kg" control={control} render={({ field }) => (
                            <TextField {...field} label="Weight (kg)" type="number" fullWidth required error={!!errors.weight_kg} helperText={errors.weight_kg?.message} />
                        )} />
                        {/* Height Field */}
                        <Controller name="height_cm" control={control} render={({ field }) => (
                            <TextField {...field} label="Height (cm)" type="number" fullWidth required error={!!errors.height_cm} helperText={errors.height_cm?.message} />
                        )} />
                        {/* Goal Weight Field */}
                        <Controller name="goal_weight_kg" control={control} render={({ field }) => (
                            <TextField {...field} label="Goal Weight (kg)" type="number" fullWidth required error={!!errors.goal_weight_kg} helperText={errors.goal_weight_kg?.message} />
                        )} />

                        <Controller
                            name="targetDate"
                            control={control}
                            render={({ field }) => (
                                <TextField
                                    {...field}
                                    label="Target Date"
                                    type="date"
                                    fullWidth
                                    slotProps={{ inputLabel: { shrink: true } }}
                                    error={!!errors.targetDate}
                                    helperText={errors.targetDate?.message}
                                />
                            )}
                        />
                    </div>
                    <Button type="submit" variant="contained" color="primary" size="large" disabled={loading} className="mt-4">
                        {loading ? 'Registering...' : 'Register'}
                    </Button>
                </form>

                <Box className="mt-4 text-center">
                    <Typography variant="body2">
                        Already have an account? <Link to="/login" className="text-blue-500 hover:underline">Login here</Link>
                    </Typography>
                </Box>

            </Paper>
        </Box>
    )
}